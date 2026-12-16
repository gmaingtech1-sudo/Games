package com.spacetoscale.creatorteam.data.repo

import com.spacetoscale.creatorteam.data.remote.BackendClient
import com.spacetoscale.creatorteam.data.remote.ChatMessageDto
import com.spacetoscale.creatorteam.data.remote.ChatRequest
import com.spacetoscale.creatorteam.data.remote.ChatResponse
import com.spacetoscale.creatorteam.data.settings.SettingsStore
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.domain.Prompts

class AiRefusedException(agent: Agent, explanation: String?) :
    Exception("${agent.label} declined this request${explanation?.let { ": $it" } ?: "."}")

/** Sends prompts to ChatGPT or Claude through the backend, using the user's model choices. */
class AiService(private val api: BackendClient, private val settings: SettingsStore) {

    data class Reply(val text: String, val model: String, val inputTokens: Int, val outputTokens: Int, val truncated: Boolean)

    suspend fun ask(
        agent: Agent,
        messages: List<ChatMessageDto>,
        system: String? = null,
        long: Boolean = false,
    ): Reply {
        require(agent.isAi) { "Only ChatGPT and Claude can be asked." }
        val s = settings.current()
        val maxTokens = when {
            long -> 16000
            s.replyLength == "short" -> 2500
            s.replyLength == "long" -> 16000
            else -> 8000
        }
        val res: ChatResponse = api.chat(
            ChatRequest(
                provider = agent.provider!!,
                messages = messages,
                system = system ?: Prompts.teamSystem(agent, s),
                model = (if (agent == Agent.CHATGPT) s.openAiModel else s.claudeModel).ifBlank { null },
                maxTokens = maxTokens,
                effort = if (agent == Agent.CLAUDE) s.claudeEffort else null,
            ),
        )
        if (res.refused) throw AiRefusedException(agent, res.refusalExplanation)
        val text = if (res.truncated) res.text + "\n\n_(Reply cut short at the length limit. Ask to continue, or choose longer replies in Settings.)_" else res.text
        return Reply(text, res.model, res.usage.inputTokens, res.usage.outputTokens, res.truncated)
    }

    /** One-off request with no conversation history. */
    suspend fun single(agent: Agent, prompt: String, long: Boolean = false): Reply =
        ask(agent, listOf(ChatMessageDto("user", prompt)), long = long)
}
