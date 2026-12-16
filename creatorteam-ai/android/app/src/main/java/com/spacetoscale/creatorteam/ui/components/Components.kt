package com.spacetoscale.creatorteam.ui.components

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.domain.Agent
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// ---------------------------------------------------------------------------
// Layout

@Composable
fun ScreenScaffold(
    title: String,
    onBack: (() -> Unit)? = null,
    subtitle: String? = null,
    actions: @Composable RowScope.() -> Unit = {},
    floatingActionButton: @Composable () -> Unit = {},
    bottomBar: @Composable () -> Unit = {},
    content: @Composable (PaddingValues) -> Unit,
) {
    Scaffold(
        containerColor = Color.Transparent,
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(title, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                },
                navigationIcon = {
                    if (onBack != null) IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back") }
                },
                actions = actions,
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent, scrolledContainerColor = SpaceColors.Navy.copy(alpha = 0.9f)),
            )
        },
        floatingActionButton = floatingActionButton,
        bottomBar = bottomBar,
        content = content,
    )
}

/** Keeps content readable on tablets and in landscape. */
fun Modifier.contentWidth(): Modifier = this.widthIn(max = 840.dp)

@Composable
fun CenteredColumn(padding: PaddingValues, content: @Composable ColumnScope.() -> Unit) {
    Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.TopCenter) {
        Column(Modifier.contentWidth().fillMaxSize(), content = content)
    }
}

@Composable
fun SpaceCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    accent: Color? = null,
    padding: Dp = 16.dp,
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = RoundedCornerShape(20.dp)
    Surface(
        modifier = modifier.fillMaxWidth().then(if (onClick != null) Modifier.clip(shape).clickable(onClick = onClick) else Modifier),
        shape = shape,
        color = SpaceColors.Surface.copy(alpha = 0.86f),
        border = BorderStroke(1.dp, accent?.copy(alpha = 0.55f) ?: SpaceColors.Outline.copy(alpha = 0.7f)),
    ) {
        Column(Modifier.padding(padding).animateContentSize(), content = content)
    }
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(top = 8.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
        action?.invoke()
    }
}

@Composable
fun Muted(text: String, modifier: Modifier = Modifier, maxLines: Int = Int.MAX_VALUE) =
    Text(text, modifier = modifier, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, maxLines = maxLines, overflow = TextOverflow.Ellipsis)

@Composable
fun Pill(text: String, color: Color, modifier: Modifier = Modifier, icon: ImageVector? = null) {
    Row(
        modifier
            .clip(RoundedCornerShape(50))
            .background(color.copy(alpha = 0.16f))
            .border(1.dp, color.copy(alpha = 0.5f), RoundedCornerShape(50))
            .padding(horizontal = 10.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) { Icon(icon, null, tint = color, modifier = Modifier.size(14.dp)); Spacer(Modifier.width(4.dp)) }
        Text(text, style = MaterialTheme.typography.labelMedium, color = SpaceColors.Text, maxLines = 1)
    }
}

/** Green "Ready" or amber "Needs setup" label for a service. Never colour alone: text + icon. */
@Composable
fun ServiceStatus(name: String, ready: Boolean, modifier: Modifier = Modifier, readyText: String = "Ready", missingText: String = "Needs setup") {
    Pill(
        listOfNotNull(name.ifBlank { null }, if (ready) readyText else missingText).joinToString(" · "),
        if (ready) SpaceColors.Success else SpaceColors.Warning,
        modifier,
        if (ready) Icons.Filled.CheckCircle else Icons.Outlined.Lock,
    )
}

/** Shown wherever a feature is waiting for an account, key or permission. */
@Composable
fun NeedsSetupCard(title: String, body: String, button: String = "How to set it up", onClick: () -> Unit, modifier: Modifier = Modifier) {
    SpaceCard(modifier, accent = SpaceColors.Warning) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Outlined.Lock, null, tint = SpaceColors.Warning)
            Spacer(Modifier.width(8.dp))
            Text(title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
            Pill("Awaiting setup", SpaceColors.Warning)
        }
        Spacer(Modifier.height(6.dp))
        Text(body, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted)
        Spacer(Modifier.height(10.dp))
        FilledTonalButton(onClick = onClick) { Icon(Icons.Filled.Settings, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp)); Text(button) }
    }
}

@Composable
fun InfoNote(text: String, modifier: Modifier = Modifier, color: Color = SpaceColors.Cyan) {
    Row(
        modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(color.copy(alpha = 0.08f)).padding(12.dp),
        verticalAlignment = Alignment.Top,
    ) {
        Icon(Icons.Outlined.Info, null, tint = color, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(8.dp))
        Text(text, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted)
    }
}

@Composable
fun ErrorNote(text: String, modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(SpaceColors.Error.copy(alpha = 0.1f)).padding(12.dp),
    ) {
        Icon(Icons.Filled.ErrorOutline, null, tint = SpaceColors.Error, modifier = Modifier.size(18.dp))
        Spacer(Modifier.width(8.dp))
        Text(text, style = MaterialTheme.typography.bodySmall, color = SpaceColors.Text)
    }
}

@Composable
fun AgentAvatar(agent: Agent, size: Dp = 32.dp) {
    Box(
        Modifier.size(size).clip(CircleShape).background(Brush.linearGradient(listOf(agent.color, agent.color.copy(alpha = 0.55f)))),
        contentAlignment = Alignment.Center,
    ) {
        when (agent) {
            Agent.OWNER -> Icon(Icons.Filled.Person, null, tint = Color.White, modifier = Modifier.size(size * 0.6f))
            Agent.SYSTEM -> Icon(Icons.Filled.CheckCircle, null, tint = Color.White, modifier = Modifier.size(size * 0.6f))
            else -> Text(if (agent == Agent.CHATGPT) "G" else "C", color = Color.White, fontWeight = FontWeight.Bold, fontSize = (size.value * 0.45f).sp)
        }
    }
}

// ---------------------------------------------------------------------------
// Buttons

enum class BtnStyle { FILLED, TONAL, OUTLINED, TEXT }

@Composable
fun BusyButton(
    text: String,
    busy: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: ImageVector? = null,
    style: BtnStyle = BtnStyle.FILLED,
    color: Color? = null,
) {
    val content: @Composable RowScope.() -> Unit = {
        if (busy) {
            CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = LocalContentColor.current)
            Spacer(Modifier.width(8.dp))
        } else if (icon != null) {
            Icon(icon, null, Modifier.size(18.dp)); Spacer(Modifier.width(6.dp))
        }
        Text(text, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
    val on = enabled && !busy
    when (style) {
        BtnStyle.FILLED -> Button(onClick, modifier, enabled = on, colors = if (color != null) ButtonDefaults.buttonColors(containerColor = color) else ButtonDefaults.buttonColors(), content = content)
        BtnStyle.TONAL -> FilledTonalButton(onClick, modifier, enabled = on, content = content)
        BtnStyle.OUTLINED -> OutlinedButton(onClick, modifier, enabled = on, border = BorderStroke(1.dp, (color ?: SpaceColors.Outline).copy(alpha = if (on) 0.9f else 0.4f)), content = content)
        BtnStyle.TEXT -> TextButton(onClick, modifier, enabled = on, content = content)
    }
}

/** A pair of buttons to hand something to ChatGPT or Claude, each with its own spinner. */
@Composable
fun AgentButtons(
    verb: String,
    busy: (Agent) -> Boolean,
    onClick: (Agent) -> Unit,
    modifier: Modifier = Modifier,
    enabled: (Agent) -> Boolean = { true },
    agents: List<Agent> = Agent.ais,
) {
    FlowRow(modifier, horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        for (a in agents) {
            BusyButton(
                "$verb ${a.label}".trim(), busy(a), { onClick(a) }, enabled = enabled(a),
                icon = Icons.Filled.AutoAwesome, style = BtnStyle.OUTLINED, color = a.color,
            )
        }
    }
}

// ---------------------------------------------------------------------------
// Inputs

@Composable
fun <T> ChoiceChips(options: List<T>, selected: T?, label: (T) -> String, onSelect: (T) -> Unit, modifier: Modifier = Modifier) {
    FlowRow(modifier, horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        for (o in options) {
            FilterChip(
                selected = o == selected,
                onClick = { onSelect(o) },
                label = { Text(label(o)) },
                colors = FilterChipDefaults.filterChipColors(selectedContainerColor = SpaceColors.Blue.copy(alpha = 0.35f)),
            )
        }
    }
}

@Composable
fun <T> Dropdown(label: String, options: List<T>, selected: T, text: (T) -> String, onSelect: (T) -> Unit, modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedTextField(
            value = text(selected), onValueChange = {}, readOnly = true, label = { Text(label) },
            trailingIcon = { Icon(Icons.Filled.ArrowDropDown, null) }, modifier = Modifier.fillMaxWidth(), singleLine = true,
        )
        Box(Modifier.matchParentSize().clip(RoundedCornerShape(4.dp)).clickable { open = true })
        DropdownMenu(open, onDismissRequest = { open = false }) {
            for (o in options) DropdownMenuItem(text = { Text(text(o)) }, onClick = { onSelect(o); open = false })
        }
    }
}

@Composable
fun Field(
    value: String,
    onChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    singleLine: Boolean = true,
    minLines: Int = 1,
    maxLines: Int = if (singleLine) 1 else 12,
    placeholder: String? = null,
    number: Boolean = false,
    supporting: String? = null,
    secret: Boolean = false,
    url: Boolean = false,
) {
    OutlinedTextField(
        value = value, onValueChange = onChange, label = { Text(label) }, modifier = modifier.fillMaxWidth(),
        singleLine = singleLine, minLines = minLines, maxLines = maxLines,
        placeholder = placeholder?.let { { Text(it, color = SpaceColors.TextFaint) } },
        keyboardOptions = when {
            number -> KeyboardOptions(keyboardType = KeyboardType.Decimal)
            secret -> KeyboardOptions(keyboardType = KeyboardType.Password, autoCorrectEnabled = false)
            url -> KeyboardOptions(keyboardType = KeyboardType.Uri, autoCorrectEnabled = false)
            else -> KeyboardOptions.Default
        },
        visualTransformation = if (secret) androidx.compose.ui.text.input.PasswordVisualTransformation() else androidx.compose.ui.text.input.VisualTransformation.None,
        supportingText = supporting?.let { { Text(it) } },
    )
}

// ---------------------------------------------------------------------------
// Dialogs

@Composable
fun ConfirmDialog(title: String, text: String, confirm: String, onConfirm: () -> Unit, onDismiss: () -> Unit, destructive: Boolean = false) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = { Text(text) },
        confirmButton = {
            TextButton(onClick = { onConfirm(); onDismiss() }) { Text(confirm, color = if (destructive) SpaceColors.Error else SpaceColors.Cyan) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

@Composable
fun TextInputDialog(
    title: String,
    label: String,
    initial: String = "",
    confirm: String = "Save",
    singleLine: Boolean = true,
    message: String? = null,
    allowEmpty: Boolean = false,
    onConfirm: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    var value by rememberSaveable { mutableStateOf(initial) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                if (message != null) { Text(message, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted); Spacer(Modifier.height(8.dp)) }
                Field(value, { value = it }, label, singleLine = singleLine, minLines = if (singleLine) 1 else 4)
            }
        },
        confirmButton = { TextButton(onClick = { onConfirm(value.trim()); onDismiss() }, enabled = allowEmpty || value.isNotBlank()) { Text(confirm) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

// ---------------------------------------------------------------------------
// Content

@Composable
fun EmptyState(icon: ImageVector, title: String, body: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Column(modifier.fillMaxWidth().padding(vertical = 32.dp, horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(64.dp).clip(CircleShape).background(SpaceColors.Blue.copy(alpha = 0.15f)), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = SpaceColors.Cyan, modifier = Modifier.size(30.dp))
        }
        Spacer(Modifier.height(12.dp))
        Text(title, style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(body, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
        if (action != null) { Spacer(Modifier.height(12.dp)); action() }
    }
}

@Composable
fun Meter(progress: Float, modifier: Modifier = Modifier, color: Color = SpaceColors.Cyan) {
    LinearProgressIndicator(
        progress = { progress.coerceIn(0f, 1f) },
        modifier = modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(50)),
        color = color,
        trackColor = color.copy(alpha = 0.18f),
        drawStopIndicator = {},
        gapSize = 0.dp,
    )
}

@Composable
fun LabelValue(label: String, value: String, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().padding(vertical = 3.dp)) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted, modifier = Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.bodySmall, color = SpaceColors.Text, fontWeight = FontWeight.Medium)
    }
}

/**
 * Small Markdown renderer for AI replies: headings, bullet and numbered
 * lists, bold, italics, inline code and horizontal rules.
 */
@Composable
fun MarkdownText(text: String, modifier: Modifier = Modifier, color: Color = SpaceColors.Text) {
    val blocks = remember(text) { parseMarkdown(text) }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        for (b in blocks) {
            when (b) {
                is MdBlock.Heading -> Text(inline(b.text), style = if (b.level <= 2) MaterialTheme.typography.titleMedium else MaterialTheme.typography.titleSmall, color = color, modifier = Modifier.padding(top = 6.dp))
                is MdBlock.Bullet -> Row(Modifier.padding(start = (b.indent * 14).dp)) {
                    Text(if (b.number != null) "${b.number}." else "•", color = SpaceColors.Cyan, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.width(if (b.number != null) 26.dp else 16.dp))
                    Text(inline(b.text), style = MaterialTheme.typography.bodyMedium, color = color)
                }
                is MdBlock.Para -> Text(inline(b.text), style = MaterialTheme.typography.bodyMedium, color = color)
                MdBlock.Rule -> Box(Modifier.fillMaxWidth().padding(vertical = 6.dp).height(1.dp).background(SpaceColors.Outline))
                is MdBlock.Code -> Text(
                    b.text, style = MaterialTheme.typography.bodySmall.copy(fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace), color = color,
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).background(SpaceColors.Black.copy(alpha = 0.5f)).padding(8.dp),
                )
            }
        }
    }
}

private sealed interface MdBlock {
    data class Heading(val level: Int, val text: String) : MdBlock
    data class Bullet(val text: String, val number: String?, val indent: Int) : MdBlock
    data class Para(val text: String) : MdBlock
    data class Code(val text: String) : MdBlock
    data object Rule : MdBlock
}

private fun parseMarkdown(text: String): List<MdBlock> {
    val out = mutableListOf<MdBlock>()
    val para = StringBuilder()
    fun flush() { if (para.isNotBlank()) out += MdBlock.Para(para.toString().trim()); para.clear() }
    val lines = text.replace("\r", "").lines()
    var i = 0
    while (i < lines.size) {
        val raw = lines[i]
        val line = raw.trimEnd()
        val trimmed = line.trimStart()
        val indent = (line.length - trimmed.length) / 2
        when {
            trimmed.startsWith("```") -> {
                flush()
                val code = StringBuilder()
                i++
                while (i < lines.size && !lines[i].trimStart().startsWith("```")) { code.appendLine(lines[i]); i++ }
                out += MdBlock.Code(code.toString().trimEnd())
            }
            trimmed.isEmpty() -> flush()
            Regex("^#{1,6} ").containsMatchIn(trimmed) -> { flush(); val level = trimmed.takeWhile { it == '#' }.length; out += MdBlock.Heading(level, trimmed.drop(level).trim()) }
            trimmed == "---" || trimmed == "***" || trimmed == "___" -> { flush(); out += MdBlock.Rule }
            Regex("^[-*•] ").containsMatchIn(trimmed) -> { flush(); out += MdBlock.Bullet(trimmed.drop(2), null, indent) }
            Regex("^\\d{1,3}[.)] ").containsMatchIn(trimmed) -> {
                flush()
                val n = trimmed.takeWhile { it.isDigit() }
                out += MdBlock.Bullet(trimmed.drop(n.length + 2), n, indent)
            }
            else -> { if (para.isNotEmpty()) para.append('\n'); para.append(trimmed) }
        }
        i++
    }
    flush()
    return out
}

private fun inline(text: String) = buildAnnotatedString {
    var i = 0
    while (i < text.length) {
        when {
            text.startsWith("**", i) -> {
                val end = text.indexOf("**", i + 2)
                if (end > i) { withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append(text.substring(i + 2, end)) }; i = end + 2 } else { append(text[i]); i++ }
            }
            text[i] == '`' -> {
                val end = text.indexOf('`', i + 1)
                if (end > i) { withStyle(SpanStyle(fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace, background = Color(0x33FFFFFF))) { append(text.substring(i + 1, end)) }; i = end + 1 } else { append(text[i]); i++ }
            }
            (text[i] == '*' || text[i] == '_') && i + 1 < text.length && text[i + 1] != ' ' && (i == 0 || text[i - 1] == ' ') -> {
                val end = text.indexOf(text[i], i + 1)
                if (end > i + 1) { withStyle(SpanStyle(fontStyle = FontStyle.Italic)) { append(text.substring(i + 1, end)) }; i = end + 1 } else { append(text[i]); i++ }
            }
            else -> { append(text[i]); i++ }
        }
    }
}

// ---------------------------------------------------------------------------
// Helpers

fun copyToClipboard(context: Context, text: String, label: String = "CreatorTeam AI") {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    cm.setPrimaryClip(ClipData.newPlainText(label, text))
}

fun shareText(context: Context, text: String, subject: String? = null) {
    val send = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"; putExtra(Intent.EXTRA_TEXT, text); subject?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
    }
    context.startActivity(Intent.createChooser(send, "Share").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
}

fun openUrl(context: Context, url: String) {
    try {
        CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(context, Uri.parse(url))
    } catch (_: Exception) {
        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}

@Composable
fun CopyShareRow(text: String, subject: String? = null, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val app = LocalApp.current
    Row(modifier) {
        IconButton(onClick = { copyToClipboard(context, text); app.work.message("Copied") }) { Icon(Icons.Filled.ContentCopy, "Copy", tint = SpaceColors.TextMuted) }
        IconButton(onClick = { shareText(context, text, subject) }) { Icon(Icons.Filled.Share, "Share", tint = SpaceColors.TextMuted) }
    }
}

private val dayFormat = SimpleDateFormat("d MMM yyyy", Locale.UK)
private val dayTimeFormat = SimpleDateFormat("d MMM, HH:mm", Locale.UK)

fun formatDate(ms: Long): String = dayFormat.format(Date(ms))
fun formatDateTime(ms: Long): String = dayTimeFormat.format(Date(ms))

fun relativeTime(ms: Long, now: Long = System.currentTimeMillis()): String {
    val d = (now - ms) / 1000
    return when {
        d < 60 -> "just now"
        d < 3600 -> "${d / 60} min ago"
        d < 86_400 -> "${d / 3600} h ago"
        d < 7 * 86_400 -> "${d / 86_400} d ago"
        else -> formatDate(ms)
    }
}

/** True while background work with this key is running. */
@Composable
fun isBusy(key: String): Boolean {
    val running by LocalApp.current.work.running.collectAsStateWithLifecycle()
    return running.containsKey(key)
}

@Composable
fun anyBusy(prefix: String): Boolean {
    val running by LocalApp.current.work.running.collectAsStateWithLifecycle()
    return running.keys.any { it.startsWith(prefix) }
}

@Composable
fun CompositionDefaults(content: @Composable () -> Unit) = CompositionLocalProvider(LocalContentColor provides SpaceColors.Text, content = content)

/** Clickable without a ripple, for rows inside cards that already highlight. */
fun Modifier.clickableNoRipple(onClick: () -> Unit): Modifier = this.clickable(onClick = onClick)

/** A button that opens the Material date picker. Shows the chosen date or "No date". */
@Composable
fun DateField(label: String, value: Long?, onChange: (Long?) -> Unit, modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }
    Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.bodySmall, color = SpaceColors.TextMuted)
            Text(value?.let { formatDate(it) } ?: "No date", style = MaterialTheme.typography.bodyMedium)
        }
        TextButton(onClick = { open = true }) { Text(if (value == null) "Set" else "Change") }
        if (value != null) TextButton(onClick = { onChange(null) }) { Text("Clear") }
    }
    if (open) {
        val state = androidx.compose.material3.rememberDatePickerState(initialSelectedDateMillis = value ?: System.currentTimeMillis())
        androidx.compose.material3.DatePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = { TextButton(onClick = { onChange(state.selectedDateMillis); open = false }) { Text("OK") } },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Cancel") } },
        ) { androidx.compose.material3.DatePicker(state) }
    }
}
