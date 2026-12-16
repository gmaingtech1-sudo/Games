package com.spacetoscale.creatorteam.thumbnail

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.ThumbnailEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.UUID

enum class ExportFormat(val ext: String, val mime: String) { PNG("png", "image/png"), JPEG("jpg", "image/jpeg") }

/** An exported thumbnail held in memory until the user picks where to save it. */
class ExportedImage(val bytes: ByteArray, val format: ExportFormat) {
    val sizeKb get() = bytes.size / 1024
    /** YouTube rejects custom thumbnails over 2 MB. */
    val overYouTubeLimit get() = bytes.size > 2 * 1024 * 1024
}

class ThumbnailRepository(
    private val context: Context,
    private val db: AppDatabase,
    val renderer: ThumbnailRenderer,
) {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; coerceInputValues = true }
    private val dir: File get() = File(context.filesDir, "thumbnails").apply { mkdirs() }

    fun observeAll() = db.thumbnails().observeAll()
    suspend fun get(id: Long) = db.thumbnails().get(id)

    fun decode(entity: ThumbnailEntity): ThumbDoc = runCatching { json.decodeFromString(ThumbDoc.serializer(), entity.docJson) }.getOrDefault(ThumbDoc())
    fun encode(doc: ThumbDoc): String = json.encodeToString(ThumbDoc.serializer(), doc)

    suspend fun create(name: String, doc: ThumbDoc, projectId: Long?): Long {
        val id = db.thumbnails().insert(ThumbnailEntity(name = name, docJson = encode(doc), projectId = projectId))
        val preview = savePreview(id, doc)
        db.thumbnails().get(id)?.let { db.thumbnails().update(it.copy(previewPath = preview)) }
        return id
    }

    suspend fun save(entity: ThumbnailEntity, doc: ThumbDoc, name: String = entity.name) {
        val preview = savePreview(entity.id, doc)
        db.thumbnails().update(entity.copy(name = name, docJson = encode(doc), previewPath = preview, updatedAt = System.currentTimeMillis()))
    }

    suspend fun duplicate(entity: ThumbnailEntity): Long = create("${entity.name} (copy)", decode(entity), entity.projectId)

    suspend fun delete(entity: ThumbnailEntity) {
        entity.previewPath?.let { File(it).delete() }
        db.thumbnails().delete(entity)
    }

    private suspend fun savePreview(id: Long, doc: ThumbDoc): String = withContext(Dispatchers.Default) {
        val bmp = renderer.render(doc, 480, 270)
        val f = File(dir, "preview_$id.jpg")
        f.outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 85, it) }
        bmp.recycle()
        f.absolutePath
    }

    /** Copies a picked image into the thumbnail folder so the design keeps working if the original moves. */
    suspend fun importImage(uri: Uri): String = withContext(Dispatchers.IO) {
        val out = File(dir, "img_${UUID.randomUUID()}.img")
        context.contentResolver.openInputStream(uri)?.use { input -> out.outputStream().use { input.copyTo(it) } }
            ?: error("Couldn't open that image.")
        out.absolutePath
    }

    fun importFile(file: File): String {
        val out = File(dir, "img_${UUID.randomUUID()}.img")
        file.copyTo(out, overwrite = true)
        return out.absolutePath
    }

    /** Renders the final 1280×720 image. */
    suspend fun export(doc: ThumbDoc, format: ExportFormat, jpegQuality: Int = 92): ExportedImage = withContext(Dispatchers.Default) {
        val bmp = renderer.render(doc)
        val bytes = ByteArrayOutputStream().use { out ->
            bmp.compress(if (format == ExportFormat.PNG) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG, if (format == ExportFormat.PNG) 100 else jpegQuality, out)
            out.toByteArray()
        }
        bmp.recycle()
        ExportedImage(bytes, format)
    }
}
