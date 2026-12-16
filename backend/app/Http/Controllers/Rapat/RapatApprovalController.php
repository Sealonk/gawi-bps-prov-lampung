<?php

namespace App\Http\Controllers\Rapat;

use App\Http\Controllers\Controller;
use App\Http\Requests\Rapat\SaveRapatApprovalRequest;
use App\Models\RapatApproval;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class RapatApprovalController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = RapatApproval::with(['rapatBooking', 'approvedBy']);

        if ($request->has('rapat_booking_id')) {
            $query->where('rapat_booking_id', $request->rapat_booking_id);
        }

        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        $perPage = $request->query('per_page', 10);
        $approvals = $query->latest()->paginate($perPage);

        return response()->json([
            'status' => 'success',
            'data' => $approvals,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(SaveRapatApprovalRequest $request)
    {
        $approval = RapatApproval::create($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Approval created successfully',
            'data' => $approval,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $approval = RapatApproval::with(['rapatBooking', 'approvedBy'])->find($id);

        if (! $approval) {
            return response()->json([
                'status' => 'error',
                'message' => 'Approval not found',
            ], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $approval,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(SaveRapatApprovalRequest $request, string $id)
    {
        $approval = RapatApproval::find($id);

        if (! $approval) {
            return response()->json([
                'status' => 'error',
                'message' => 'Approval not found',
            ], 404);
        }

        $approval->update($request->validated());

        return response()->json([
            'status' => 'success',
            'message' => 'Approval updated successfully',
            'data' => $approval,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $approval = RapatApproval::find($id);

        if (! $approval) {
            return response()->json([
                'status' => 'error',
                'message' => 'Approval not found',
            ], 404);
        }

        $approval->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Approval deleted successfully',
        ]);
    }

    /**
     * Approve the specified resource.
     */
    public function approve(Request $request, string $id)
    {
        $approval = RapatApproval::find($id);

        if (! $approval) {
            return response()->json([
                'status' => 'error',
                'message' => 'Approval not found',
            ], 404);
        }

        $approval->update([
            'status' => 'approve',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'catatan' => $request->catatan,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Approval approved successfully',
            'data' => $approval,
        ]);
    }

    /**
     * Reject the specified resource.
     */
    public function reject(Request $request, string $id)
    {
        $approval = RapatApproval::find($id);

        if (! $approval) {
            return response()->json([
                'status' => 'error',
                'message' => 'Approval not found',
            ], 404);
        }

        $approval->update([
            'status' => 'reject',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'catatan' => $request->catatan,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Approval rejected successfully',
            'data' => $approval,
        ]);
    }

    /**
     * Finish the specified resource.
     */
    public function finish(Request $request, string $id)
    {
        $approval = RapatApproval::find($id);

        if (! $approval) {
            return response()->json([
                'status' => 'error',
                'message' => 'Approval not found',
            ], 404);
        }

        $approval->update([
            'status' => 'finish',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'catatan' => $request->catatan,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Approval finished successfully',
            'data' => $approval,
        ]);
    }
}
