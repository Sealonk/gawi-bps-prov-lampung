<?php

namespace App\Http\Controllers\Dokumentasi;

use App\Http\Controllers\Controller;
use App\Http\Requests\Dokumentasi\SaveDiskusiRequest;
use App\Models\Diskusi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DiskusiController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        // Hanya tampilkan topik diskusi utama (parent_id null)
        $baseQuery = Diskusi::whereNull('parent_id');

        if ($request->filled('search')) {
            $search = $request->search;
            $baseQuery->where(function ($q) use ($search) {
                $q->where('judul', 'like', "%{$search}%")
                    ->orWhere('konten', 'like', "%{$search}%");
            });
        }

        // Hitung ringkasan topik terjawab vs belum terjawab sebelum filter reply_status diterapkan
        $total = (clone $baseQuery)->count();
        $terjawab = (clone $baseQuery)->whereHas('replies')->count();
        $summary = [
            'total' => $total,
            'terjawab' => $terjawab,
            'belum_terjawab' => max(0, $total - $terjawab),
        ];

        $query = (clone $baseQuery)
            ->with(['user.pegawai', 'user.roles', 'votes', 'replies.user.pegawai', 'replies.user.roles'])
            ->withCount(['replies', 'votes']);

        $replyStatus = $request->query('reply_status');
        if ($replyStatus === 'terjawab') {
            $query->whereHas('replies');
        } elseif ($replyStatus === 'belum_terjawab') {
            $query->whereDoesntHave('replies');
        }

        // Sort by latest or popular
        if ($request->filled('sort') && $request->sort === 'popular') {
            $query->orderBy('likes_count', 'desc');
        } else {
            $query->latest();
        }

        $perPage = (int) $request->query('per_page', 10);
        $diskusis = $query->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $diskusis,
            'summary' => $summary,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(SaveDiskusiRequest $request)
    {
        $validated = $request->validated();

        try {
            $diskusi = Diskusi::create([
                'user_email' => $request->user()->email,
                'judul' => $validated['judul'] ?? null,
                'konten' => $validated['konten'],
                'parent_id' => $validated['parent_id'] ?? null,
                'likes_count' => 0,
                'dislikes_count' => 0,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => ! empty($validated['parent_id']) ? 'Reply posted successfully' : 'Discussion started successfully',
                'data' => $diskusi->load(['user.pegawai', 'user.roles']),
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create discussion: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Reply to a discussion.
     */
    public function reply(SaveDiskusiRequest $request, string $id)
    {
        return $this->store($request);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $diskusi = Diskusi::with(['user.pegawai', 'user.roles', 'votes', 'replies.user.pegawai', 'replies.user.roles', 'replies.votes'])
            ->withCount(['replies', 'votes'])
            ->find($id);

        if (! $diskusi) {
            return response()->json([
                'status' => 'error',
                'message' => 'Discussion not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $diskusi,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(SaveDiskusiRequest $request, string $id)
    {
        $diskusi = Diskusi::find($id);

        if (! $diskusi) {
            return response()->json([
                'status' => 'error',
                'message' => 'Discussion not found',
            ], 404);
        }

        // Pastikan pengguna adalah pemilik diskusi
        if ($diskusi->user_email !== $request->user()->email) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $validated = $request->validated();

        try {
            $diskusi->update([
                'judul' => array_key_exists('judul', $validated) ? $validated['judul'] : $diskusi->judul,
                'konten' => $validated['konten'],
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Discussion updated successfully',
                'data' => $diskusi,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update discussion: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $diskusi = Diskusi::find($id);

        if (! $diskusi) {
            return response()->json([
                'status' => 'error',
                'message' => 'Discussion not found',
            ], 404);
        }

        // Ensure user owns the discussion or has admin privileges (optional check)
        if ($diskusi->user_email !== $request->user()->email) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        try {
            $diskusi->delete();

            return response()->json([
                'status' => 'success',
                'message' => 'Discussion deleted successfully',
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to delete discussion: '.$e->getMessage(),
            ], 500);
        }
    }
}
