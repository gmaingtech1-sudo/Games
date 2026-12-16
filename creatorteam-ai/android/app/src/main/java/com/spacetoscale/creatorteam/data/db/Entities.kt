package com.spacetoscale.creatorteam.data.db

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Assignee
import com.spacetoscale.creatorteam.domain.DocKind
import com.spacetoscale.creatorteam.domain.IdeaStatus
import com.spacetoscale.creatorteam.domain.MediaType
import com.spacetoscale.creatorteam.domain.MessageKind
import com.spacetoscale.creatorteam.domain.MetricSource
import com.spacetoscale.creatorteam.domain.ProductionFormat
import com.spacetoscale.creatorteam.domain.ProjectStatus
import com.spacetoscale.creatorteam.domain.ReviewState
import com.spacetoscale.creatorteam.domain.StudioSection
import com.spacetoscale.creatorteam.domain.TaskPriority
import com.spacetoscale.creatorteam.domain.TaskStatus
import com.spacetoscale.creatorteam.domain.VideoLength
import com.spacetoscale.creatorteam.domain.VideoStyle
import kotlinx.serialization.Serializable

@Serializable
@Entity(tableName = "projects")
data class ProjectEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val description: String = "",
    val status: ProjectStatus = ProjectStatus.IDEA,
    val style: VideoStyle = VideoStyle.SPACE_ASTRONOMY,
    val length: VideoLength = VideoLength.TEN_TO_TWENTY,
    val targetDate: Long? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "tasks",
    foreignKeys = [ForeignKey(entity = ProjectEntity::class, parentColumns = ["id"], childColumns = ["projectId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("projectId")],
)
data class TaskEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val projectId: Long? = null,
    val title: String,
    val notes: String = "",
    val assignee: Assignee = Assignee.ME,
    val status: TaskStatus = TaskStatus.TODO,
    val priority: TaskPriority = TaskPriority.NORMAL,
    val dueDate: Long? = null,
    /** What ChatGPT or Claude produced for this task, waiting for your approval. */
    val aiResult: String? = null,
    val aiReview: ReviewState = ReviewState.NONE,
    val createdAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
)

@Serializable
@Entity(
    tableName = "notes",
    foreignKeys = [ForeignKey(entity = ProjectEntity::class, parentColumns = ["id"], childColumns = ["projectId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("projectId")],
)
data class NoteEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val projectId: Long? = null,
    val title: String,
    val body: String = "",
    val pinned: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

/** Saved scripts, storyboards, AI outputs and analyses. */
@Serializable
@Entity(
    tableName = "documents",
    foreignKeys = [ForeignKey(entity = ProjectEntity::class, parentColumns = ["id"], childColumns = ["projectId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("projectId")],
)
data class DocumentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val projectId: Long? = null,
    val kind: DocKind = DocKind.OTHER,
    val title: String,
    val body: String,
    val author: Agent = Agent.OWNER,
    val review: ReviewState = ReviewState.NONE,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "productions",
    foreignKeys = [ForeignKey(entity = ProjectEntity::class, parentColumns = ["id"], childColumns = ["projectId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("projectId", unique = true)],
)
data class ProductionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val projectId: Long,
    val format: ProductionFormat = ProductionFormat.DOCUMENTARY,
    val topic: String = "",
    val audience: String = "",
    val keyPoints: String = "",
    val tone: String = "",
    val style: VideoStyle = VideoStyle.CINEMATIC_DOCUMENTARY,
    val length: VideoLength = VideoLength.TEN_TO_TWENTY,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "sections",
    foreignKeys = [ForeignKey(entity = ProductionEntity::class, parentColumns = ["id"], childColumns = ["productionId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index(value = ["productionId", "section"], unique = true)],
)
data class SectionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val productionId: Long,
    val section: StudioSection,
    val content: String = "",
    val author: Agent = Agent.OWNER,
    val review: ReviewState = ReviewState.NONE,
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "scenes",
    foreignKeys = [ForeignKey(entity = ProductionEntity::class, parentColumns = ["id"], childColumns = ["productionId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("productionId")],
)
data class SceneEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val productionId: Long,
    val orderIndex: Int,
    val title: String = "",
    val durationSec: Int = 30,
    val visuals: String = "",
    val narration: String = "",
    val onScreenText: String = "",
    val audio: String = "",
    val footage: String = "",
    val notes: String = "",
)

/** Checklist items. ownerType is "production" or "upload"; ownerId is the production or project id. */
@Serializable
@Entity(tableName = "checklist_items", indices = [Index(value = ["ownerType", "ownerId"])])
data class ChecklistItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val ownerType: String,
    val ownerId: Long,
    val orderIndex: Int,
    val category: String,
    val text: String,
    val done: Boolean = false,
)

@Serializable
@Entity(
    tableName = "threads",
    foreignKeys = [ForeignKey(entity = ProjectEntity::class, parentColumns = ["id"], childColumns = ["projectId"], onDelete = ForeignKey.SET_NULL)],
    indices = [Index("projectId")],
)
data class ThreadEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val projectId: Long? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "messages",
    foreignKeys = [ForeignKey(entity = ThreadEntity::class, parentColumns = ["id"], childColumns = ["threadId"], onDelete = ForeignKey.CASCADE)],
    indices = [Index("threadId")],
)
data class MessageEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val threadId: Long,
    val author: Agent,
    val content: String,
    val kind: MessageKind = MessageKind.CHAT,
    /** The message this one reviews or improves. */
    val replyToId: Long? = null,
    /** Messages answering the same prompt side by side share a group. */
    val compareGroup: String? = null,
    val review: ReviewState = ReviewState.NONE,
    val model: String? = null,
    val inputTokens: Int = 0,
    val outputTokens: Int = 0,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(tableName = "ideas")
data class IdeaEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val hook: String = "",
    val description: String = "",
    val source: Agent = Agent.OWNER,
    val status: IdeaStatus = IdeaStatus.NEW,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "thumbnails",
    foreignKeys = [ForeignKey(entity = ProjectEntity::class, parentColumns = ["id"], childColumns = ["projectId"], onDelete = ForeignKey.SET_NULL)],
    indices = [Index("projectId")],
)
data class ThumbnailEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val projectId: Long? = null,
    val name: String,
    val docJson: String,
    val previewPath: String? = null,
    val updatedAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(tableName = "media_assets")
data class MediaAssetEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val type: MediaType,
    val title: String,
    /** Path inside the app's private files directory. */
    val filePath: String,
    val mimeType: String,
    val source: String,
    val prompt: String = "",
    val durationMs: Long? = null,
    val projectId: Long? = null,
    val createdAt: Long = System.currentTimeMillis(),
)

/** A video generation running on the backend (Google Veo). */
@Serializable
@Entity(tableName = "generation_jobs")
data class GenerationJobEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val remoteId: String,
    val kind: String,
    val prompt: String,
    val status: String,
    val error: String? = null,
    val assetId: Long? = null,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(tableName = "video_metrics")
data class VideoMetricEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val youtubeId: String? = null,
    val title: String,
    val publishedAt: Long? = null,
    val durationSec: Int? = null,
    val views: Long = 0,
    val likes: Long? = null,
    val comments: Long? = null,
    val subscribersGained: Long? = null,
    val watchTimeHours: Double? = null,
    val avgViewDurationSec: Int? = null,
    val avgPercentViewed: Double? = null,
    val impressions: Long? = null,
    val ctrPercent: Double? = null,
    val source: MetricSource = MetricSource.MANUAL,
    val notes: String = "",
    val importedAt: Long = System.currentTimeMillis(),
)

/** A daily record of the channel's public totals, so growth can be charted over time. */
@Serializable
@Entity(tableName = "channel_snapshots")
data class ChannelSnapshotEntity(
    @PrimaryKey val epochDay: Long,
    val subscribers: Long?,
    val views: Long,
    val videos: Long,
)

/** Last successful responses from the backend, so screens work offline. */
@Entity(tableName = "cache")
data class CacheEntity(
    @PrimaryKey val key: String,
    val json: String,
    val fetchedAt: Long = System.currentTimeMillis(),
)
