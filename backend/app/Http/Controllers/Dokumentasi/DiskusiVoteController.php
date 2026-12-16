<?php

namespace App\Http\Controllers\Dokumentasi;

use App\Http\Controllers\Controller;
use App\Models\Diskusi;
use App\Models\DiskusiVote;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class DiskusiVoteController extends Controller
{
    /**
     * Store or update a vote.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'discussion_id' => 'required|exists:diskusis,id',
            'vote_type' => 'required|in:like,dislike',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation error',
                'errors' => $validator->errors(),
            ], 422);
        }

        try {
            DB::beginTransaction();

            $userEmail = $request->user()->email;
            $discussionId = $request->discussion_id;
            $voteType = $request->vote_type;

            // Check if user already voted
            $existingVote = DiskusiVote::where('user_email', $userEmail)
                ->where('discussion_id', $discussionId)
                ->first();

            $diskusi = Diskusi::find($discussionId);

            if ($existingVote) {
                // If same vote type, remove vote (toggle off)
                if ($existingVote->vote_type === $voteType) {
                    $existingVote->delete();

                    // Decrement count
                    if ($voteType === 'like') {
                        $diskusi->decrement('likes_count');
                    } else {
                        $diskusi->decrement('dislikes_count');
                    }

                    $message = 'Vote removed';
                } else {
                    // Change vote type
                    $oldVoteType = $existingVote->vote_type;
                    $existingVote->update(['vote_type' => $voteType]);

                    // Update counts
                    if ($oldVoteType === 'like') {
                        $diskusi->decrement('likes_count');
                        $diskusi->increment('dislikes_count');
                    } else {
                        $diskusi->decrement('dislikes_count');
                        $diskusi->increment('likes_count');
                    }

                    $message = 'Vote updated';
                }
            } else {
                // Create new vote
                DiskusiVote::create([
                    'user_email' => $userEmail,
                    'discussion_id' => $discussionId,
                    'vote_type' => $voteType,
                ]);

                // Increment count
                if ($voteType === 'like') {
                    $diskusi->increment('likes_count');
                } else {
                    $diskusi->increment('dislikes_count');
                }

                $message = 'Vote added';
            }

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => $message,
                'data' => [
                    'likes_count' => $diskusi->likes_count,
                    'dislikes_count' => $diskusi->dislikes_count,
                    'user_vote' => $existingVote && $existingVote->vote_type === $voteType ? null : $voteType,
                ],
            ]);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to vote: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * Vote on a discussion.
     */
    public function vote(Request $request, string $id)
    {
        $request->merge(['discussion_id' => $id]);

        return $this->store($request);
    }

    /**
     * Remove the specified resource from storage.
     * (Optional: handled via store logic toggle, but good to have explicit delete)
     */
    public function destroy(string $id)
    {
        // Not implemented as toggle logic in store covers removal
        return response()->json([
            'status' => 'error',
            'message' => 'Use store endpoint to toggle vote',
        ], 405);
    }
}
