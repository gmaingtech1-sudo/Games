package com.spacetoscale.creatorteam

import android.content.Context
import com.spacetoscale.creatorteam.data.BackupManager
import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.remote.BackendClient
import com.spacetoscale.creatorteam.data.repo.AiService
import com.spacetoscale.creatorteam.data.repo.ChannelRepository
import com.spacetoscale.creatorteam.data.repo.CollabRepository
import com.spacetoscale.creatorteam.data.repo.ConnectionRepository
import com.spacetoscale.creatorteam.data.repo.MediaRepository
import com.spacetoscale.creatorteam.data.repo.ProjectRepository
import com.spacetoscale.creatorteam.data.repo.StudioRepository
import com.spacetoscale.creatorteam.data.settings.KeystoreTokenProvider
import com.spacetoscale.creatorteam.data.settings.SecureTokenStore
import com.spacetoscale.creatorteam.data.settings.SettingsStore
import com.spacetoscale.creatorteam.data.settings.TokenProvider
import com.spacetoscale.creatorteam.media.AudioPlayer
import com.spacetoscale.creatorteam.media.MediaExporter
import com.spacetoscale.creatorteam.media.OnDeviceTts
import com.spacetoscale.creatorteam.thumbnail.ThumbnailRenderer
import com.spacetoscale.creatorteam.thumbnail.ThumbnailRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import com.spacetoscale.creatorteam.ui.WorkRunner

/** Creates and holds the app's long-lived objects. */
class AppContainer(
    context: Context,
    val db: AppDatabase = AppDatabase.create(context),
    val tokens: TokenProvider = KeystoreTokenProvider(SecureTokenStore(context.applicationContext)),
) {
    private val appContext = context.applicationContext
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    val settings = SettingsStore(appContext)
    val api = BackendClient(tokens, { settings.current().backendUrl })
    val connection = ConnectionRepository(api, tokens, settings)
    val ai = AiService(api, settings)
    val collab = CollabRepository(db, ai)
    val projects = ProjectRepository(db, ai, settings)
    val studio = StudioRepository(db, ai, collab)
    val channel = ChannelRepository(db, api)
    val media = MediaRepository(appContext, db, api)
    val thumbnails = ThumbnailRepository(appContext, db, ThumbnailRenderer(appContext))
    val backup = BackupManager(db, appContext.filesDir)
    val exporter = MediaExporter(appContext)
    val player = AudioPlayer()
    val deviceTts by lazy { OnDeviceTts(appContext) }
    val work = WorkRunner(scope)

    /** Text handed from one screen to another (for example a script sent to the narration tool). */
    val narrationHandoff = MutableStateFlow<String?>(null)
}
