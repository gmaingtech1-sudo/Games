package com.spacetoscale.creatorteam.data.settings

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

/** Everything the user configures. Nothing secret lives here. */
data class AppSettings(
    val onboardingDone: Boolean = false,
    val backendUrl: String = "",
    val signedInDevice: String = "",
    val channelName: String = "Space To Scale TV",
    val niche: String = "Space, astronomy and science documentaries that show the true scale of the universe",
    val audience: String = "Curious viewers aged 16–45 who love space, science and big ideas",
    val tone: String = "Cinematic, awe-inspiring and accurate, in British English",
    val uploadSchedule: String = "One long-form documentary a week plus Shorts",
    val subscriberGoal: Long = 0,
    val openAiModel: String = "",
    val claudeModel: String = "",
    val claudeEffort: String = "high",
    val replyLength: String = "standard",
)

class SettingsStore(private val context: Context) {
    private object Keys {
        val onboarding = booleanPreferencesKey("onboarding_done")
        val backendUrl = stringPreferencesKey("backend_url")
        val signedInDevice = stringPreferencesKey("signed_in_device")
        val channelName = stringPreferencesKey("channel_name")
        val niche = stringPreferencesKey("niche")
        val audience = stringPreferencesKey("audience")
        val tone = stringPreferencesKey("tone")
        val schedule = stringPreferencesKey("upload_schedule")
        val subscriberGoal = longPreferencesKey("subscriber_goal")
        val openAiModel = stringPreferencesKey("openai_model")
        val claudeModel = stringPreferencesKey("claude_model")
        val claudeEffort = stringPreferencesKey("claude_effort")
        val replyLength = stringPreferencesKey("reply_length")
    }

    val settings: Flow<AppSettings> = context.dataStore.data.map { p ->
        val d = AppSettings()
        AppSettings(
            onboardingDone = p[Keys.onboarding] ?: false,
            backendUrl = p[Keys.backendUrl] ?: "",
            signedInDevice = p[Keys.signedInDevice] ?: "",
            channelName = p[Keys.channelName] ?: d.channelName,
            niche = p[Keys.niche] ?: d.niche,
            audience = p[Keys.audience] ?: d.audience,
            tone = p[Keys.tone] ?: d.tone,
            uploadSchedule = p[Keys.schedule] ?: d.uploadSchedule,
            subscriberGoal = p[Keys.subscriberGoal] ?: 0,
            openAiModel = p[Keys.openAiModel] ?: "",
            claudeModel = p[Keys.claudeModel] ?: "",
            claudeEffort = p[Keys.claudeEffort] ?: d.claudeEffort,
            replyLength = p[Keys.replyLength] ?: d.replyLength,
        )
    }

    suspend fun current(): AppSettings = settings.first()

    suspend fun setOnboardingDone(done: Boolean) = context.dataStore.edit { it[Keys.onboarding] = done }
    suspend fun setBackend(url: String, device: String) = context.dataStore.edit {
        it[Keys.backendUrl] = url
        it[Keys.signedInDevice] = device
    }
    suspend fun setChannelProfile(name: String, niche: String, audience: String, tone: String, schedule: String, goal: Long) =
        context.dataStore.edit {
            it[Keys.channelName] = name
            it[Keys.niche] = niche
            it[Keys.audience] = audience
            it[Keys.tone] = tone
            it[Keys.schedule] = schedule
            it[Keys.subscriberGoal] = goal
        }
    suspend fun setModels(openAi: String, claude: String, effort: String, replyLength: String) = context.dataStore.edit {
        it[Keys.openAiModel] = openAi
        it[Keys.claudeModel] = claude
        it[Keys.claudeEffort] = effort
        it[Keys.replyLength] = replyLength
    }
}
