package com.spacetoscale.creatorteam.media

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/** Saving and sharing files without any storage permission. */
class MediaExporter(private val context: Context) {
    private val authority = "${context.packageName}.files"

    /** Writes bytes or a file to a location the user picked with the system file picker. */
    suspend fun writeTo(uri: Uri, file: File) = withContext(Dispatchers.IO) {
        context.contentResolver.openOutputStream(uri, "w")?.use { out -> file.inputStream().use { it.copyTo(out) } }
            ?: error("Couldn't write to that location.")
    }

    suspend fun writeTo(uri: Uri, bytes: ByteArray) = withContext(Dispatchers.IO) {
        context.contentResolver.openOutputStream(uri, "w")?.use { it.write(bytes) } ?: error("Couldn't write to that location.")
    }

    suspend fun readText(uri: Uri): String = withContext(Dispatchers.IO) {
        context.contentResolver.openInputStream(uri)?.use { it.readBytes().decodeToString() } ?: error("Couldn't open that file.")
    }

    /** True where files can be saved straight into Pictures/Music/Movies without a permission (Android 10+). */
    val canSaveToCollections get() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

    /** Saves into the shared Pictures, Music or Movies folder (Android 10+). Returns a short description of where. */
    suspend fun saveToCollection(name: String, mime: String, bytes: ByteArray? = null, file: File? = null): String = withContext(Dispatchers.IO) {
        check(canSaveToCollections) { "Use 'Save as…' on this Android version." }
        val (collection, dir) = when {
            mime.startsWith("image/") -> MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_PICTURES
            mime.startsWith("audio/") -> MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_MUSIC
            mime.startsWith("video/") -> MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_MOVIES
            else -> MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) to Environment.DIRECTORY_DOWNLOADS
        }
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, "$dir/CreatorTeam AI")
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val resolver = context.contentResolver
        val uri = resolver.insert(collection, values) ?: error("Couldn't create the file.")
        try {
            resolver.openOutputStream(uri)?.use { out ->
                when {
                    bytes != null -> out.write(bytes)
                    file != null -> file.inputStream().use { it.copyTo(out) }
                }
            }
            values.clear(); values.put(MediaStore.MediaColumns.IS_PENDING, 0)
            resolver.update(uri, values, null, null)
        } catch (e: Exception) {
            resolver.delete(uri, null, null)
            throw e
        }
        "$dir/CreatorTeam AI/$name"
    }

    fun uriFor(file: File): Uri = FileProvider.getUriForFile(context, authority, file)

    fun shareIntent(file: File, mime: String, subject: String? = null): Intent {
        val uri = uriFor(file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            subject?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        return Intent.createChooser(send, "Share").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    fun shareText(text: String, subject: String? = null): Intent {
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
            subject?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
        }
        return Intent.createChooser(send, "Share").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    /** Copies to a shareable cache file (for bytes not yet on disk). */
    fun cacheFile(name: String, bytes: ByteArray): File {
        val dir = File(context.cacheDir, "shared").apply { mkdirs() }
        return File(dir, name).apply { writeBytes(bytes) }
    }
}
