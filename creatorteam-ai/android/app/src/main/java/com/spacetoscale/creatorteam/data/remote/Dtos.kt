package com.spacetoscale.creatorteam.data.remote

import kotlinx.serialization.Serializable

@Serializable data class HealthResponse(val ok: Boolean = false, val name: String = "", val version: String = "")
@Serializable data class LoginRequest(val accessCode: String, val deviceName: String)
@Serializable data class LoginResponse(val token: String, val sessionId: String, val deviceName: String)

@Serializable data class ErrorBody(val error: ErrorDetail? = null)
@Serializable data class ErrorDetail(val code: String = "error", val message: String = "Something went wrong.", val service: String? = null)

@Serializable data class StatusResponse(val version: String = "", val session: SessionInfo? = null, val services: Services = Services())
@Serializable data class SessionInfo(val id: String = "", val deviceName: String = "")
@Serializable data class Services(
    val openai: OpenAiService = OpenAiService(),
    val anthropic: ModelService = ModelService(),
    val elevenlabs: ModelService = ModelService(),
    val veo: ModelService = ModelService(),
    val youtube: YouTubeStatus = YouTubeStatus(),
)
@Serializable data class OpenAiService(val configured: Boolean = false, val model: String? = null, val imageModel: String? = null, val ttsModel: String? = null)
@Serializable data class ModelService(val configured: Boolean = false, val model: String? = null, val ttsModel: String? = null)
@Serializable data class YouTubeStatus(
    val oauthConfigured: Boolean = false,
    val connected: Boolean = false,
    val channelId: String? = null,
    val channelTitle: String? = null,
    val connectedAt: Long? = null,
    val writeAccess: Boolean = false,
)

@Serializable data class ChatMessageDto(val role: String, val content: String)
@Serializable data class ChatRequest(
    val provider: String,
    val messages: List<ChatMessageDto>,
    val system: String? = null,
    val model: String? = null,
    val maxTokens: Int = 8000,
    val effort: String? = null,
)
@Serializable data class Usage(val inputTokens: Int = 0, val outputTokens: Int = 0)
@Serializable data class ChatResponse(
    val provider: String = "",
    val text: String = "",
    val model: String = "",
    val stopReason: String? = null,
    val refused: Boolean = false,
    val refusalExplanation: String? = null,
    val truncated: Boolean = false,
    val usage: Usage = Usage(),
)

@Serializable data class ModelInfo(val id: String, val name: String = id)
@Serializable data class ModelDefaults(val openai: String = "", val anthropic: String = "")
@Serializable data class ModelsResponse(
    val defaults: ModelDefaults = ModelDefaults(),
    val openai: List<ModelInfo> = emptyList(),
    val anthropic: List<ModelInfo> = emptyList(),
    val errors: Map<String, String> = emptyMap(),
)

@Serializable data class ImageRequest(val prompt: String, val size: String = "1536x1024", val quality: String = "high")
@Serializable data class ImageResponse(val base64: String, val revisedPrompt: String? = null, val mime: String = "image/png", val model: String? = null)

@Serializable data class VoiceDto(
    val id: String,
    val name: String,
    val gender: String? = null,
    val accent: String? = null,
    val age: String? = null,
    val description: String? = null,
    val useCase: String? = null,
    val category: String? = null,
    val previewUrl: String? = null,
    val british: Boolean = false,
)
@Serializable data class VoicesResponse(val voices: List<VoiceDto> = emptyList())
@Serializable data class TtsRequest(
    val provider: String,
    val voice: String,
    val text: String,
    val modelId: String? = null,
    val stability: Float? = null,
    val similarity: Float? = null,
    val speed: Float? = null,
    val instructions: String? = null,
)
@Serializable data class MusicRequest(val prompt: String, val lengthMs: Long, val instrumental: Boolean = true)
@Serializable data class SfxRequest(val text: String, val durationSeconds: Float? = null, val loop: Boolean = false)

@Serializable data class VideoJobRequest(
    val prompt: String,
    val durationSeconds: Int = 8,
    val aspectRatio: String = "16:9",
    val resolution: String = "720p",
    val negativePrompt: String? = null,
)
@Serializable data class VideoJobResponse(val jobId: String = "", val status: String = "", val error: String? = null, val model: String? = null)

@Serializable data class ConnectRequest(val access: String)
@Serializable data class ConnectResponse(val authUrl: String, val scopes: List<String> = emptyList())

@Serializable data class ChannelDto(
    val id: String,
    val title: String = "",
    val description: String = "",
    val customUrl: String? = null,
    val publishedAt: String? = null,
    val thumbnailUrl: String? = null,
    val subscriberCount: Long? = null,
    val viewCount: Long = 0,
    val videoCount: Long = 0,
    val uploadsPlaylistId: String? = null,
)
@Serializable data class YtVideoDto(
    val id: String,
    val title: String = "",
    val description: String = "",
    val publishedAt: String? = null,
    val thumbnailUrl: String? = null,
    val tags: List<String> = emptyList(),
    val durationSec: Int? = null,
    val privacyStatus: String? = null,
    val views: Long = 0,
    val likes: Long? = null,
    val comments: Long? = null,
)
@Serializable data class VideosResponse(val videos: List<YtVideoDto> = emptyList())
@Serializable data class DailyRow(
    val day: String,
    val views: Double? = null,
    val watchMinutes: Double? = null,
    val averageViewDurationSec: Double? = null,
    val averageViewPercentage: Double? = null,
    val subscribersGained: Double? = null,
    val subscribersLost: Double? = null,
    val likes: Double? = null,
    val comments: Double? = null,
    val shares: Double? = null,
    val impressions: Double? = null,
    val ctr: Double? = null,
)
@Serializable data class DailyResponse(
    val startDate: String = "",
    val endDate: String = "",
    val rows: List<DailyRow> = emptyList(),
    val reachAvailable: Boolean = false,
    val reachError: String? = null,
)
@Serializable data class VideoAnalyticsDto(
    val id: String,
    val title: String = "",
    val publishedAt: String? = null,
    val durationSec: Int? = null,
    val thumbnailUrl: String? = null,
    val views: Double? = null,
    val watchMinutes: Double? = null,
    val averageViewDurationSec: Double? = null,
    val averageViewPercentage: Double? = null,
    val subscribersGained: Double? = null,
    val likes: Double? = null,
    val comments: Double? = null,
    val impressions: Double? = null,
    val ctr: Double? = null,
)
@Serializable data class VideoAnalyticsResponse(
    val startDate: String = "",
    val endDate: String = "",
    val reachAvailable: Boolean = false,
    val videos: List<VideoAnalyticsDto> = emptyList(),
)
@Serializable data class RetentionPoint(val position: Double = 0.0, val watchRatio: Double? = null, val relativePerformance: Double? = null)
@Serializable data class RetentionResponse(val videoId: String = "", val points: List<RetentionPoint> = emptyList())
@Serializable data class UpdateVideoRequest(val title: String? = null, val description: String? = null, val tags: List<String>? = null)
@Serializable data class UpdateVideoResponse(val id: String = "", val title: String? = null)
@Serializable data class SetThumbnailResponse(val ok: Boolean = false, val thumbnailUrl: String? = null)

@Serializable data class SessionDto(val id: String, val deviceName: String, val createdAt: Long, val lastUsedAt: Long, val current: Boolean = false)
@Serializable data class SessionsResponse(val sessions: List<SessionDto> = emptyList())
@Serializable data class UsageItem(
    val provider: String,
    val kind: String,
    val requests: Int = 0,
    val succeeded: Int = 0,
    val inputTokens: Long = 0,
    val outputTokens: Long = 0,
    val units: Long = 0,
)
@Serializable data class UsageResponse(val days: Int = 30, val items: List<UsageItem> = emptyList())
@Serializable data class OkResponse(val ok: Boolean = true)
