package com.spacetoscale.creatorteam.data

import androidx.room.withTransaction
import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.ChannelSnapshotEntity
import com.spacetoscale.creatorteam.data.db.ChecklistItemEntity
import com.spacetoscale.creatorteam.data.db.DocumentEntity
import com.spacetoscale.creatorteam.data.db.GenerationJobEntity
import com.spacetoscale.creatorteam.data.db.IdeaEntity
import com.spacetoscale.creatorteam.data.db.MediaAssetEntity
import com.spacetoscale.creatorteam.data.db.MessageEntity
import com.spacetoscale.creatorteam.data.db.NoteEntity
import com.spacetoscale.creatorteam.data.db.ProductionEntity
import com.spacetoscale.creatorteam.data.db.ProjectEntity
import com.spacetoscale.creatorteam.data.db.SceneEntity
import com.spacetoscale.creatorteam.data.db.SectionEntity
import com.spacetoscale.creatorteam.data.db.TaskEntity
import com.spacetoscale.creatorteam.data.db.ThreadEntity
import com.spacetoscale.creatorteam.data.db.ThumbnailEntity
import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.File

@Serializable
data class BackupFile(
    val format: String = "creatorteam-backup",
    val version: Int = 1,
    val createdAt: Long = System.currentTimeMillis(),
    val projects: List<ProjectEntity> = emptyList(),
    val tasks: List<TaskEntity> = emptyList(),
    val notes: List<NoteEntity> = emptyList(),
    val documents: List<DocumentEntity> = emptyList(),
    val productions: List<ProductionEntity> = emptyList(),
    val sections: List<SectionEntity> = emptyList(),
    val scenes: List<SceneEntity> = emptyList(),
    val checklist: List<ChecklistItemEntity> = emptyList(),
    val threads: List<ThreadEntity> = emptyList(),
    val messages: List<MessageEntity> = emptyList(),
    val ideas: List<IdeaEntity> = emptyList(),
    val thumbnails: List<ThumbnailEntity> = emptyList(),
    val media: List<MediaAssetEntity> = emptyList(),
    val jobs: List<GenerationJobEntity> = emptyList(),
    val metrics: List<VideoMetricEntity> = emptyList(),
    val snapshots: List<ChannelSnapshotEntity> = emptyList(),
) {
    val itemCount get() = projects.size + tasks.size + notes.size + documents.size + productions.size + scenes.size +
        threads.size + messages.size + ideas.size + thumbnails.size + metrics.size
}

/**
 * Exports everything you've written in the app to one JSON file, and restores
 * it. Media files (audio, images, video) aren't inside the backup: export
 * those from the Media library.
 */
class BackupManager(private val db: AppDatabase, private val filesDir: File) {
    val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; prettyPrint = false }

    suspend fun export(): String {
        val b = BackupFile(
            projects = db.projects().all(),
            tasks = db.tasks().all(),
            notes = db.notes().all(),
            documents = db.documents().all(),
            productions = db.studio().all(),
            sections = db.studio().allSections(),
            scenes = db.studio().allScenes(),
            checklist = db.checklists().all(),
            threads = db.threads().all(),
            messages = db.threads().allMessages(),
            ideas = db.ideas().all(),
            thumbnails = db.thumbnails().all(),
            media = db.media().all(),
            jobs = db.media().allJobs(),
            metrics = db.metrics().all(),
            snapshots = db.metrics().allSnapshots(),
        )
        return json.encodeToString(BackupFile.serializer(), b)
    }

    fun parse(text: String): BackupFile {
        // The format marker has a default value, so check it is really in the file before decoding.
        val marker = runCatching {
            (json.parseToJsonElement(text) as? kotlinx.serialization.json.JsonObject)?.get("format")
                ?.let { (it as? kotlinx.serialization.json.JsonPrimitive)?.content }
        }.getOrNull()
        require(marker == "creatorteam-backup") { "That isn't a CreatorTeam AI backup file." }
        val b = runCatching { json.decodeFromString(BackupFile.serializer(), text) }
            .getOrElse { throw IllegalArgumentException("That isn't a CreatorTeam AI backup file.") }
        require(b.format == "creatorteam-backup") { "That isn't a CreatorTeam AI backup file." }
        require(b.version <= 1) { "This backup was made by a newer version of the app. Update the app first." }
        return b
    }

    /** Replaces everything in the app with the backup's contents. */
    suspend fun restore(b: BackupFile) {
        db.withTransaction {
            db.clearAllTables()
            db.projects().insertAll(b.projects)
            db.tasks().insertAll(b.tasks)
            db.notes().insertAll(b.notes)
            db.documents().insertAll(b.documents)
            db.studio().insertAllProductions(b.productions)
            db.studio().insertAllSections(b.sections)
            db.studio().insertAllScenes(b.scenes)
            db.checklists().replaceAll(b.checklist)
            db.threads().insertAll(b.threads)
            db.threads().insertAllMessages(b.messages)
            db.ideas().insertAll(b.ideas)
            // Previews are regenerated when a thumbnail is next saved; media rows only if their file is still here.
            db.thumbnails().insertAll(b.thumbnails.map { if (it.previewPath != null && !File(it.previewPath).exists()) it.copy(previewPath = null) else it })
            db.media().insertAll(b.media.filter { File(it.filePath).exists() })
            db.media().insertAllJobs(b.jobs.filter { it.status != "running" })
            db.metrics().insertAll(b.metrics)
            db.metrics().insertAllSnapshots(b.snapshots)
        }
    }

    /** Deletes all app data on this phone (not on the backend or YouTube). */
    suspend fun eraseAll() {
        db.withTransaction { db.clearAllTables() }
        listOf("media", "thumbnails").forEach { File(filesDir, it).deleteRecursively() }
    }
}
