<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Video;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class VideoController extends Controller
{
    public function index(Request $request)
    {
        $perPage = (int) $request->query('per_page', 10);
        $videos = Video::with('user:id,name,email,role')
            ->latest()
            ->paginate($perPage);

        return response()->json($videos);
    }

    public function show($id)
    {
        $video = Video::with('user:id,name,email,role')->find($id);

        if (!$video) {
            return response()->json(['message' => 'Video tidak ditemukan'], 404);
        }

        return response()->json(['data' => $video]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'nullable|string',
            'category' => 'nullable|string|max:100',
            'file' => 'required|file|mimes:mp4,mov,avi,mkv,jpg,jpeg,png,webp|max:20480',
        ]);

        $path = $request->file('file')->store('videos', 'public');

        $video = Video::create([
            'user_id' => auth('api')->id(),
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'category' => $validated['category'] ?? 'General',
            'file_path' => $path,
        ]);

        return response()->json([
            'message' => 'Konten berhasil diunggah',
            'data' => $video->load('user:id,name,email,role'),
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $video = Video::find($id);

        if (!$video) {
            return response()->json(['message' => 'Video tidak ditemukan'], 404);
        }

        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'category' => 'nullable|string|max:100',
            'file' => 'nullable|file|mimes:mp4,mov,avi,mkv,jpg,jpeg,png,webp|max:20480',
        ]);

        if ($request->hasFile('file')) {
            if ($video->file_path && Storage::disk('public')->exists($video->file_path)) {
                Storage::disk('public')->delete($video->file_path);
            }
            $video->file_path = $request->file('file')->store('videos', 'public');
        }

        if (array_key_exists('title', $validated)) {
            $video->title = $validated['title'];
        }
        if (array_key_exists('description', $validated)) {
            $video->description = $validated['description'];
        }
        if (array_key_exists('category', $validated)) {
            $video->category = $validated['category'];
        }

        $video->save();

        return response()->json([
            'message' => 'Konten berhasil diperbarui',
            'data' => $video->load('user:id,name,email,role'),
        ]);
    }

    public function destroy($id)
    {
        $video = Video::find($id);

        if (!$video) {
            return response()->json(['message' => 'Video tidak ditemukan'], 404);
        }

        if ($video->file_path && Storage::disk('public')->exists($video->file_path)) {
            Storage::disk('public')->delete($video->file_path);
        }

        $video->delete();

        return response()->json([
            'message' => 'Konten berhasil dihapus',
        ]);
    }
}