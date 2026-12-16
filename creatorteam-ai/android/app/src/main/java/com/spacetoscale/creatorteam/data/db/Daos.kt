package com.spacetoscale.creatorteam.data.db

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import androidx.room.Upsert
import com.spacetoscale.creatorteam.domain.StudioSection
import kotlinx.coroutines.flow.Flow

data class ProjectWithProgress(
    val id: Long,
    val title: String,
    val description: String,
    val status: com.spacetoscale.creatorteam.domain.ProjectStatus,
    val style: com.spacetoscale.creatorteam.domain.VideoStyle,
    val length: com.spacetoscale.creatorteam.domain.VideoLength,
    val targetDate: Long?,
    val updatedAt: Long,
    val totalTasks: Int,
    val doneTasks: Int,
)

@Dao
interface ProjectDao {
    @Query("SELECT * FROM projects ORDER BY updatedAt DESC")
    fun observeAll(): Flow<List<ProjectEntity>>

    @Query(
        """SELECT p.id, p.title, p.description, p.status, p.style, p.length, p.targetDate, p.updatedAt,
           (SELECT COUNT(*) FROM tasks t WHERE t.projectId = p.id) AS totalTasks,
           (SELECT COUNT(*) FROM tasks t WHERE t.projectId = p.id AND t.status = 'DONE') AS doneTasks
           FROM projects p ORDER BY CASE WHEN p.status = 'PUBLISHED' THEN 1 ELSE 0 END, p.updatedAt DESC""",
    )
    fun observeWithProgress(): Flow<List<ProjectWithProgress>>

    @Query("SELECT * FROM projects WHERE id = :id")
    fun observe(id: Long): Flow<ProjectEntity?>

    @Query("SELECT * FROM projects WHERE id = :id")
    suspend fun get(id: Long): ProjectEntity?

    @Query("SELECT * FROM projects")
    suspend fun all(): List<ProjectEntity>

    @Insert suspend fun insert(p: ProjectEntity): Long
    @Update suspend fun update(p: ProjectEntity)
    @Delete suspend fun delete(p: ProjectEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<ProjectEntity>)
}

@Dao
interface TaskDao {
    @Query("SELECT * FROM tasks WHERE projectId = :projectId ORDER BY CASE status WHEN 'DONE' THEN 1 ELSE 0 END, dueDate IS NULL, dueDate, priority DESC, id")
    fun observeForProject(projectId: Long): Flow<List<TaskEntity>>

    @Query("SELECT * FROM tasks WHERE status != 'DONE' ORDER BY dueDate IS NULL, dueDate, CASE priority WHEN 'HIGH' THEN 0 WHEN 'NORMAL' THEN 1 ELSE 2 END, id")
    fun observeOpen(): Flow<List<TaskEntity>>

    @Query("SELECT * FROM tasks ORDER BY id")
    suspend fun all(): List<TaskEntity>

    @Query("SELECT * FROM tasks WHERE id = :id") suspend fun get(id: Long): TaskEntity?
    @Query("SELECT * FROM tasks WHERE id = :id") fun observe(id: Long): Flow<TaskEntity?>
    @Insert suspend fun insert(t: TaskEntity): Long
    @Update suspend fun update(t: TaskEntity)
    @Delete suspend fun delete(t: TaskEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<TaskEntity>)
}

@Dao
interface NoteDao {
    @Query("SELECT * FROM notes WHERE projectId = :projectId ORDER BY pinned DESC, updatedAt DESC")
    fun observeForProject(projectId: Long): Flow<List<NoteEntity>>
    @Query("SELECT * FROM notes ORDER BY id") suspend fun all(): List<NoteEntity>
    @Insert suspend fun insert(n: NoteEntity): Long
    @Update suspend fun update(n: NoteEntity)
    @Delete suspend fun delete(n: NoteEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<NoteEntity>)
}

@Dao
interface DocumentDao {
    @Query("SELECT * FROM documents WHERE projectId = :projectId ORDER BY updatedAt DESC")
    fun observeForProject(projectId: Long): Flow<List<DocumentEntity>>
    @Query("SELECT * FROM documents ORDER BY updatedAt DESC")
    fun observeAll(): Flow<List<DocumentEntity>>
    @Query("SELECT * FROM documents WHERE id = :id") fun observe(id: Long): Flow<DocumentEntity?>
    @Query("SELECT * FROM documents ORDER BY id") suspend fun all(): List<DocumentEntity>
    @Insert suspend fun insert(d: DocumentEntity): Long
    @Update suspend fun update(d: DocumentEntity)
    @Delete suspend fun delete(d: DocumentEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<DocumentEntity>)
}

@Dao
interface StudioDao {
    @Query("SELECT * FROM productions WHERE projectId = :projectId") fun observeForProject(projectId: Long): Flow<ProductionEntity?>
    @Query("SELECT * FROM productions WHERE projectId = :projectId") suspend fun forProject(projectId: Long): ProductionEntity?
    @Query("SELECT * FROM productions WHERE id = :id") fun observe(id: Long): Flow<ProductionEntity?>
    @Query("SELECT * FROM productions WHERE id = :id") suspend fun get(id: Long): ProductionEntity?
    @Query("SELECT * FROM productions ORDER BY updatedAt DESC") fun observeAll(): Flow<List<ProductionEntity>>
    @Query("SELECT * FROM productions ORDER BY id") suspend fun all(): List<ProductionEntity>
    @Insert suspend fun insert(p: ProductionEntity): Long
    @Update suspend fun update(p: ProductionEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAllProductions(items: List<ProductionEntity>)

    @Query("SELECT * FROM sections WHERE productionId = :productionId") fun observeSections(productionId: Long): Flow<List<SectionEntity>>
    @Query("SELECT * FROM sections WHERE productionId = :productionId AND section = :section") suspend fun section(productionId: Long, section: StudioSection): SectionEntity?
    @Query("SELECT * FROM sections ORDER BY id") suspend fun allSections(): List<SectionEntity>
    @Upsert suspend fun upsertSection(s: SectionEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAllSections(items: List<SectionEntity>)

    @Query("SELECT * FROM scenes WHERE productionId = :productionId ORDER BY orderIndex") fun observeScenes(productionId: Long): Flow<List<SceneEntity>>
    @Query("SELECT * FROM scenes WHERE productionId = :productionId ORDER BY orderIndex") suspend fun scenes(productionId: Long): List<SceneEntity>
    @Query("SELECT * FROM scenes ORDER BY id") suspend fun allScenes(): List<SceneEntity>
    @Insert suspend fun insertScene(s: SceneEntity): Long
    @Insert suspend fun insertScenes(s: List<SceneEntity>)
    @Update suspend fun updateScene(s: SceneEntity)
    @Update suspend fun updateScenes(s: List<SceneEntity>)
    @Delete suspend fun deleteScene(s: SceneEntity)
    @Query("DELETE FROM scenes WHERE productionId = :productionId") suspend fun deleteScenes(productionId: Long)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAllScenes(items: List<SceneEntity>)

    @Transaction
    suspend fun replaceScenes(productionId: Long, scenes: List<SceneEntity>) {
        deleteScenes(productionId)
        insertScenes(scenes)
    }
}

@Dao
interface ChecklistDao {
    @Query("SELECT * FROM checklist_items WHERE ownerType = :type AND ownerId = :ownerId ORDER BY orderIndex")
    fun observe(type: String, ownerId: Long): Flow<List<ChecklistItemEntity>>
    @Query("SELECT COUNT(*) FROM checklist_items WHERE ownerType = :type AND ownerId = :ownerId")
    suspend fun count(type: String, ownerId: Long): Int
    @Query("SELECT * FROM checklist_items ORDER BY id") suspend fun all(): List<ChecklistItemEntity>
    @Insert suspend fun insertAll(items: List<ChecklistItemEntity>)
    @Insert suspend fun insert(item: ChecklistItemEntity): Long
    @Update suspend fun update(item: ChecklistItemEntity)
    @Delete suspend fun delete(item: ChecklistItemEntity)
    @Query("UPDATE checklist_items SET done = 0 WHERE ownerType = :type AND ownerId = :ownerId") suspend fun reset(type: String, ownerId: Long)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun replaceAll(items: List<ChecklistItemEntity>)
}

@Dao
interface ThreadDao {
    @Query("SELECT * FROM threads ORDER BY updatedAt DESC") fun observeAll(): Flow<List<ThreadEntity>>
    @Query("SELECT * FROM threads WHERE projectId = :projectId ORDER BY updatedAt DESC") fun observeForProject(projectId: Long): Flow<List<ThreadEntity>>
    @Query("SELECT * FROM threads WHERE id = :id") fun observe(id: Long): Flow<ThreadEntity?>
    @Query("SELECT * FROM threads WHERE id = :id") suspend fun get(id: Long): ThreadEntity?
    @Query("SELECT * FROM threads ORDER BY id") suspend fun all(): List<ThreadEntity>
    @Insert suspend fun insert(t: ThreadEntity): Long
    @Update suspend fun update(t: ThreadEntity)
    @Delete suspend fun delete(t: ThreadEntity)
    @Query("UPDATE threads SET updatedAt = :now WHERE id = :id") suspend fun touch(id: Long, now: Long = System.currentTimeMillis())
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<ThreadEntity>)

    @Query("SELECT * FROM messages WHERE threadId = :threadId ORDER BY createdAt, id") fun observeMessages(threadId: Long): Flow<List<MessageEntity>>
    @Query("SELECT * FROM messages WHERE threadId = :threadId ORDER BY createdAt, id") suspend fun messages(threadId: Long): List<MessageEntity>
    @Query("SELECT * FROM messages WHERE id = :id") suspend fun message(id: Long): MessageEntity?
    @Query("SELECT * FROM messages ORDER BY id") suspend fun allMessages(): List<MessageEntity>
    @Query("SELECT COUNT(*) FROM messages WHERE review = 'PENDING'") fun observePendingReviews(): Flow<Int>
    @Insert suspend fun insertMessage(m: MessageEntity): Long
    @Update suspend fun updateMessage(m: MessageEntity)
    @Delete suspend fun deleteMessage(m: MessageEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAllMessages(items: List<MessageEntity>)
}

@Dao
interface IdeaDao {
    @Query("SELECT * FROM ideas WHERE status != 'DISMISSED' ORDER BY CASE status WHEN 'SHORTLISTED' THEN 0 WHEN 'NEW' THEN 1 ELSE 2 END, createdAt DESC")
    fun observeActive(): Flow<List<IdeaEntity>>
    @Query("SELECT * FROM ideas ORDER BY id") suspend fun all(): List<IdeaEntity>
    @Insert suspend fun insert(i: IdeaEntity): Long
    @Insert suspend fun insertMany(i: List<IdeaEntity>)
    @Update suspend fun update(i: IdeaEntity)
    @Delete suspend fun delete(i: IdeaEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<IdeaEntity>)
}

@Dao
interface ThumbnailDao {
    @Query("SELECT * FROM thumbnails ORDER BY updatedAt DESC") fun observeAll(): Flow<List<ThumbnailEntity>>
    @Query("SELECT * FROM thumbnails WHERE id = :id") suspend fun get(id: Long): ThumbnailEntity?
    @Query("SELECT * FROM thumbnails ORDER BY id") suspend fun all(): List<ThumbnailEntity>
    @Insert suspend fun insert(t: ThumbnailEntity): Long
    @Update suspend fun update(t: ThumbnailEntity)
    @Delete suspend fun delete(t: ThumbnailEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<ThumbnailEntity>)
}

@Dao
interface MediaDao {
    @Query("SELECT * FROM media_assets ORDER BY createdAt DESC") fun observeAll(): Flow<List<MediaAssetEntity>>
    @Query("SELECT * FROM media_assets WHERE id = :id") suspend fun get(id: Long): MediaAssetEntity?
    @Query("SELECT * FROM media_assets WHERE id = :id") fun observe(id: Long): Flow<MediaAssetEntity?>
    @Insert suspend fun insert(m: MediaAssetEntity): Long
    @Update suspend fun update(m: MediaAssetEntity)
    @Delete suspend fun delete(m: MediaAssetEntity)
    @Query("SELECT * FROM media_assets ORDER BY id") suspend fun all(): List<MediaAssetEntity>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<MediaAssetEntity>)
    @Query("SELECT * FROM generation_jobs ORDER BY id") suspend fun allJobs(): List<GenerationJobEntity>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAllJobs(items: List<GenerationJobEntity>)

    @Query("SELECT * FROM generation_jobs ORDER BY createdAt DESC") fun observeJobs(): Flow<List<GenerationJobEntity>>
    @Query("SELECT * FROM generation_jobs WHERE status = 'running'") suspend fun runningJobs(): List<GenerationJobEntity>
    @Insert suspend fun insertJob(j: GenerationJobEntity): Long
    @Update suspend fun updateJob(j: GenerationJobEntity)
    @Delete suspend fun deleteJob(j: GenerationJobEntity)
}

@Dao
interface MetricsDao {
    @Query("SELECT * FROM video_metrics ORDER BY COALESCE(publishedAt, importedAt) DESC") fun observeAll(): Flow<List<VideoMetricEntity>>
    @Query("SELECT * FROM video_metrics WHERE id = :id") fun observe(id: Long): Flow<VideoMetricEntity?>
    @Query("SELECT * FROM video_metrics ORDER BY id") suspend fun all(): List<VideoMetricEntity>
    @Query("SELECT * FROM video_metrics WHERE youtubeId = :youtubeId LIMIT 1") suspend fun byYoutubeId(youtubeId: String): VideoMetricEntity?
    @Insert suspend fun insert(m: VideoMetricEntity): Long
    @Update suspend fun update(m: VideoMetricEntity)
    @Delete suspend fun delete(m: VideoMetricEntity)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAll(items: List<VideoMetricEntity>)

    @Upsert suspend fun upsertSnapshot(s: ChannelSnapshotEntity)
    @Query("SELECT * FROM channel_snapshots ORDER BY epochDay") fun observeSnapshots(): Flow<List<ChannelSnapshotEntity>>
    @Query("SELECT * FROM channel_snapshots ORDER BY epochDay") suspend fun allSnapshots(): List<ChannelSnapshotEntity>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun insertAllSnapshots(items: List<ChannelSnapshotEntity>)
}

@Dao
interface CacheDao {
    @Query("SELECT * FROM cache WHERE `key` = :key") suspend fun get(key: String): CacheEntity?
    @Query("SELECT * FROM cache WHERE `key` = :key") fun observe(key: String): Flow<CacheEntity?>
    @Upsert suspend fun put(e: CacheEntity)
    @Query("DELETE FROM cache") suspend fun clear()
}
