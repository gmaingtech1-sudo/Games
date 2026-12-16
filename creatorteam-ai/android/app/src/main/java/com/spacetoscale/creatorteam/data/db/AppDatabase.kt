package com.spacetoscale.creatorteam.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        ProjectEntity::class, TaskEntity::class, NoteEntity::class, DocumentEntity::class,
        ProductionEntity::class, SectionEntity::class, SceneEntity::class, ChecklistItemEntity::class,
        ThreadEntity::class, MessageEntity::class, IdeaEntity::class, ThumbnailEntity::class,
        MediaAssetEntity::class, GenerationJobEntity::class, VideoMetricEntity::class,
        ChannelSnapshotEntity::class, CacheEntity::class,
    ],
    version = 1,
    exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun projects(): ProjectDao
    abstract fun tasks(): TaskDao
    abstract fun notes(): NoteDao
    abstract fun documents(): DocumentDao
    abstract fun studio(): StudioDao
    abstract fun checklists(): ChecklistDao
    abstract fun threads(): ThreadDao
    abstract fun ideas(): IdeaDao
    abstract fun thumbnails(): ThumbnailDao
    abstract fun media(): MediaDao
    abstract fun metrics(): MetricsDao
    abstract fun cache(): CacheDao

    companion object {
        fun create(context: Context, inMemory: Boolean = false): AppDatabase {
            val builder = if (inMemory) {
                Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java)
            } else {
                Room.databaseBuilder(context, AppDatabase::class.java, "creatorteam.db")
            }
            return builder.build()
        }
    }
}
