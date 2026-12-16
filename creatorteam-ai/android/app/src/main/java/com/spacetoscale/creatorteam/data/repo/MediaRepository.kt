package com.spacetoscale.creatorteam.data.repo

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.util.Base64
import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.GenerationJobEntity
import com.spacetoscale.creatorteam.data.db.MediaAssetEntity
import com.spacetoscale.creatorteam.data.remote.BackendClient
import com.spacetoscale.creatorteam.data.remote.ImageRequest
import com.spacetoscale.creatorteam.data.remote.MusicRequest
import com.spacetoscale.creatorteam.data.remote.SfxRequest
import com.spacetoscale.creatorteam.data.remote.TtsRequest
import com.spacetoscale.creatorteam.data.remote.VideoJobRequest
import com.spacetoscale.creatorteam.data.remote.VoicesResponse
import com.spacetoscale.creatorteam.data.remote.userMessage
import com.spacetoscale.creatorteam.domain.MediaType
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * The media library: narration, music, sound effects, images and video clips.
 * Files live in the app's private storage; every generated file is a real
 * file returned by a service (nothing is simulated).
 */
class MediaRepository(private val context: Context, private val db: AppDatabase, private val api: BackendClient) {
    val mediaDir: File get() = File(context.filesDir, "media").apply { mkdirs() }

    fun observeAssets() = db.media().observeAll()
    fun observeAsset(id: Long) = db.media().observe(id)
    fun observeJobs() = db.media().observeJobs()
    suspend fun asset(id: Long) = db.media().get(id)

    fun newFile(prefix: String, ext: String): File {
        val stamp = SimpleDateFormat("yyyyMMdd_HHmmss_SSS", Locale.UK).format(Date())
        return File(mediaDir, "${prefix}_$stamp.$ext")
    }

    fun file(asset: MediaAssetEntity) = File(asset.filePath)

    suspend fun addLocal(file: File, type: MediaType, title: String, source: String, mime: String, prompt: String = "", projectId: Long? = null): Long {
        val duration = if (type != MediaType.IMAGE) durationOf(file) else null
        return db.media().insert(
            MediaAssetEntity(type = type, title = title, filePath = file.absolutePath, mimeType = mime, source = source, prompt = prompt, durationMs = duration, projectId = projectId),
        )
    }

    suspend fun rename(asset: MediaAssetEntity, title: String) = db.media().update(asset.copy(title = title))

    suspend fun delete(asset: MediaAssetEntity) {
        withContext(Dispatchers.IO) { File(asset.filePath).delete() }
        db.media().delete(asset)
    }

    /** Copies a file the user picked (audio, image or video) into the library. */
    suspend fun import(uri: Uri, type: MediaType, title: String): Long {
        val mime = context.contentResolver.getType(uri) ?: when (type) {
            MediaType.AUDIO -> "audio/mpeg"; MediaType.IMAGE -> "image/png"; MediaType.VIDEO -> "video/mp4"
        }
        val ext = when {
            mime.contains("wav") -> "wav"; mime.contains("mpeg") && type == MediaType.AUDIO -> "mp3"; mime.contains("mp4") && type == MediaType.AUDIO -> "m4a"
            mime.contains("ogg") -> "ogg"; mime.contains("png") -> "png"; mime.contains("jpeg") || mime.contains("jpg") -> "jpg"; mime.contains("webp") -> "webp"
            type == MediaType.VIDEO -> "mp4"; else -> "bin"
        }
        val out = newFile("import", ext)
        withContext(Dispatchers.IO) {
            context.contentResolver.openInputStream(uri)?.use { input -> out.outputStream().use { input.copyTo(it) } }
                ?: error("Couldn't open that file.")
        }
        return addLocal(out, type, title, "Imported", mime)
    }

    suspend fun voices(provider: String): VoicesResponse = api.voices(provider)

    /**
     * Narration through ElevenLabs or OpenAI. Long text is sent in chunks at
     * sentence boundaries and the MP3 parts are joined into one file.
     */
    suspend fun narrate(
        provider: String,
        voiceId: String,
        voiceName: String,
        text: String,
        stability: Float? = null,
        similarity: Float? = null,
        speed: Float? = null,
        instructions: String? = null,
        modelId: String? = null,
        onProgress: (Int, Int) -> Unit = { _, _ -> },
    ): Long {
        val chunks = chunkText(text, 2400)
        require(chunks.isNotEmpty()) { "There's no text to read." }
        val out = newFile("narration", "mp3")
        val parts = mutableListOf<File>()
        try {
            for ((i, chunk) in chunks.withIndex()) {
                onProgress(i, chunks.size)
                val part = File(context.cacheDir, "tts_part_$i.mp3")
                api.tts(TtsRequest(provider, voiceId, chunk, modelId, stability, similarity, speed, instructions), part)
                parts += part
            }
            onProgress(chunks.size, chunks.size)
            withContext(Dispatchers.IO) {
                out.outputStream().use { o -> parts.forEach { p -> p.inputStream().use { it.copyTo(o) } } }
            }
        } finally {
            parts.forEach { it.delete() }
        }
        val source = if (provider == "elevenlabs") "ElevenLabs" else "OpenAI TTS"
        return addLocal(out, MediaType.AUDIO, "Narration — $voiceName", source, "audio/mpeg", prompt = text.take(500))
    }

    suspend fun music(prompt: String, seconds: Int, instrumental: Boolean): Long {
        val out = newFile("music", "mp3")
        api.music(MusicRequest(prompt, seconds * 1000L, instrumental), out)
        return addLocal(out, MediaType.AUDIO, "Music — ${prompt.take(40)}", "ElevenLabs Music", "audio/mpeg", prompt)
    }

    suspend fun soundEffect(prompt: String, seconds: Float?): Long {
        val out = newFile("sfx", "mp3")
        api.sfx(SfxRequest(prompt, seconds), out)
        return addLocal(out, MediaType.AUDIO, "Sound effect — ${prompt.take(40)}", "ElevenLabs SFX", "audio/mpeg", prompt)
    }

    suspend fun image(prompt: String, size: String = "1536x1024", quality: String = "high"): Long {
        val res = api.image(ImageRequest(prompt, size, quality))
        val out = newFile("image", "png")
        withContext(Dispatchers.IO) { out.writeBytes(Base64.decode(res.base64, Base64.DEFAULT)) }
        return addLocal(out, MediaType.IMAGE, "Image — ${prompt.take(40)}", "OpenAI ${res.model ?: "image"}", "image/png", res.revisedPrompt ?: prompt)
    }

    suspend fun startVideo(prompt: String, seconds: Int, aspect: String, resolution: String, negative: String?): Long {
        val res = api.startVideo(VideoJobRequest(prompt, seconds, aspect, resolution, negative?.ifBlank { null }))
        return db.media().insertJob(GenerationJobEntity(remoteId = res.jobId, kind = "video", prompt = prompt, status = res.status.ifBlank { "running" }))
    }

    /** Checks running video jobs and downloads any that have finished. Returns how many finished. */
    suspend fun pollJobs(): Int {
        var finished = 0
        for (job in db.media().runningJobs()) {
            try {
                val st = api.videoStatus(job.remoteId)
                when (st.status) {
                    "succeeded" -> {
                        val out = newFile("video", "mp4")
                        api.downloadVideo(job.remoteId, out)
                        val assetId = addLocal(out, MediaType.VIDEO, "Video — ${job.prompt.take(40)}", "Google Veo", "video/mp4", job.prompt)
                        db.media().updateJob(job.copy(status = "succeeded", assetId = assetId))
                        finished++
                    }
                    "failed" -> db.media().updateJob(job.copy(status = "failed", error = st.error ?: "Video generation failed."))
                }
            } catch (e: Exception) {
                db.media().updateJob(job.copy(error = "Last check failed: ${e.userMessage}"))
            }
        }
        return finished
    }

    suspend fun deleteJob(job: GenerationJobEntity) = db.media().deleteJob(job)

    private suspend fun durationOf(file: File): Long? = withContext(Dispatchers.IO) {
        runCatching {
            val r = MediaMetadataRetriever()
            try {
                r.setDataSource(file.absolutePath)
                r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull()
            } finally {
                r.release()
            }
        }.getOrNull()
    }

    companion object {
        /** Splits text into pieces of at most [max] characters, preferring paragraph and sentence breaks. */
        fun chunkText(text: String, max: Int): List<String> {
            val clean = text.trim()
            if (clean.isEmpty()) return emptyList()
            if (clean.length <= max) return listOf(clean)
            val sentences = Regex("(?<=[.!?…])\\s+|\\n{2,}").split(clean).map { it.trim() }.filter { it.isNotEmpty() }
            val out = mutableListOf<String>()
            val sb = StringBuilder()
            for (s in sentences) {
                if (s.length > max) {
                    if (sb.isNotEmpty()) { out += sb.toString(); sb.clear() }
                    s.chunked(max).forEach { out += it }
                    continue
                }
                if (sb.length + s.length + 1 > max) { out += sb.toString(); sb.clear() }
                if (sb.isNotEmpty()) sb.append(' ')
                sb.append(s)
            }
            if (sb.isNotEmpty()) out += sb.toString()
            return out
        }
    }
}
