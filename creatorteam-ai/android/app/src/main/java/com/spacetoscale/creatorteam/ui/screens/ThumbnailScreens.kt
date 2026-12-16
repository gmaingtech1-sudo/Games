package com.spacetoscale.creatorteam.ui.screens

import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import android.graphics.Bitmap
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateRotation
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Redo
import androidx.compose.material.icons.automirrored.filled.Undo
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.CenterFocusStrong
import androidx.compose.material.icons.outlined.Collections
import androidx.compose.material.icons.outlined.Crop169
import androidx.compose.material.icons.outlined.FileDownload
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Interests
import androidx.compose.material.icons.outlined.PhotoLibrary
import androidx.compose.material.icons.outlined.Shuffle
import androidx.compose.material.icons.outlined.TextFields
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.spacetoscale.creatorteam.data.db.MediaAssetEntity
import com.spacetoscale.creatorteam.data.db.ThumbnailEntity
import com.spacetoscale.creatorteam.data.settings.AppSettings
import com.spacetoscale.creatorteam.domain.MediaType
import com.spacetoscale.creatorteam.domain.Prompts
import com.spacetoscale.creatorteam.thumbnail.BackgroundKind
import com.spacetoscale.creatorteam.thumbnail.ExportFormat
import com.spacetoscale.creatorteam.thumbnail.ExportedImage
import com.spacetoscale.creatorteam.thumbnail.LayerType
import com.spacetoscale.creatorteam.thumbnail.ShapeKind
import com.spacetoscale.creatorteam.thumbnail.SpaceTemplate
import com.spacetoscale.creatorteam.thumbnail.THUMB_HEIGHT
import com.spacetoscale.creatorteam.thumbnail.THUMB_WIDTH
import com.spacetoscale.creatorteam.thumbnail.ThumbBackground
import com.spacetoscale.creatorteam.thumbnail.ThumbDoc
import com.spacetoscale.creatorteam.thumbnail.ThumbFont
import com.spacetoscale.creatorteam.thumbnail.ThumbLayer
import com.spacetoscale.creatorteam.ui.LocalApp
import com.spacetoscale.creatorteam.ui.LocalNav
import com.spacetoscale.creatorteam.ui.SettingsRoute
import com.spacetoscale.creatorteam.ui.ThumbnailEditorRoute
import com.spacetoscale.creatorteam.ui.UiMessage
import com.spacetoscale.creatorteam.ui.components.AgentButtons
import com.spacetoscale.creatorteam.ui.components.BtnStyle
import com.spacetoscale.creatorteam.ui.components.BusyButton
import com.spacetoscale.creatorteam.ui.components.ChoiceChips
import com.spacetoscale.creatorteam.ui.components.ConfirmDialog
import com.spacetoscale.creatorteam.ui.components.Dropdown
import com.spacetoscale.creatorteam.ui.components.EmptyState
import com.spacetoscale.creatorteam.ui.components.ErrorNote
import com.spacetoscale.creatorteam.ui.components.Field
import com.spacetoscale.creatorteam.ui.components.InfoNote
import com.spacetoscale.creatorteam.ui.components.Muted
import com.spacetoscale.creatorteam.ui.components.NeedsSetupCard
import com.spacetoscale.creatorteam.ui.components.RemoteImage
import com.spacetoscale.creatorteam.ui.components.ScreenScaffold
import com.spacetoscale.creatorteam.ui.components.SectionTitle
import com.spacetoscale.creatorteam.ui.components.SpaceCard
import com.spacetoscale.creatorteam.ui.components.TextInputDialog
import com.spacetoscale.creatorteam.ui.components.contentWidth
import com.spacetoscale.creatorteam.ui.components.relativeTime
import com.spacetoscale.creatorteam.ui.theme.SpaceColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.conflate
import kotlinx.coroutines.withContext
import java.io.File
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

// ---------------------------------------------------------------------------
// Gallery

private val presets = listOf("centre" to "Big title", "left" to "Title left", "question" to "Question", "badge" to "Badge + title")

@Composable
fun ThumbnailsScreen() {
    val app = LocalApp.current
    val nav = LocalNav.current
    val thumbs by remember { app.thumbnails.observeAll() }.collectAsStateWithLifecycle(emptyList())
    var creating by rememberSaveable { mutableStateOf(false) }
    var deleting by remember { mutableStateOf<ThumbnailEntity?>(null) }
    ScreenScaffold(
        title = "Thumbnails", subtitle = "1280×720 · space templates · PNG or JPEG", onBack = { nav.back() },
        floatingActionButton = { ExtendedFloatingActionButton(onClick = { creating = true }, icon = { Icon(Icons.Filled.Add, null) }, text = { Text("New thumbnail") }, containerColor = SpaceColors.Blue) },
    ) { padding ->
        LazyVerticalGrid(
            columns = GridCells.Adaptive(220.dp),
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 96.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item(span = { GridItemSpan(maxLineSpan) }) {
                InfoNote("Everything here is drawn on your phone: the space backgrounds, text and shapes need no account. Only the optional AI background uses OpenAI through your backend.")
            }
            if (thumbs.isEmpty()) item(span = { GridItemSpan(maxLineSpan) }) {
                EmptyState(Icons.Outlined.Image, "No thumbnails yet", "Start from a space template, then add your title, photos and shapes.")
            }
            items(thumbs, key = { it.id }) { t ->
                var menu by remember { mutableStateOf(false) }
                SpaceCard(onClick = { nav.to(ThumbnailEditorRoute(t.id)) }, padding = 8.dp) {
                    Box(Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(10.dp)).background(SpaceColors.Navy)) {
                        RemoteImage(t.previewPath, t.name, Modifier.fillMaxSize(), version = t.updatedAt)
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f).padding(start = 4.dp, top = 6.dp)) {
                            Text(t.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Muted("Edited ${relativeTime(t.updatedAt)}")
                        }
                        Box {
                            IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "More") }
                            DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                                DropdownMenuItem(text = { Text("Duplicate") }, leadingIcon = { Icon(Icons.Filled.ContentCopy, null) }, onClick = {
                                    menu = false; app.work.launch("thumb-dup", success = "Duplicated") { app.thumbnails.duplicate(t) }
                                })
                                DropdownMenuItem(text = { Text("Delete") }, leadingIcon = { Icon(Icons.Filled.Delete, null) }, onClick = { menu = false; deleting = t })
                            }
                        }
                    }
                }
            }
        }
    }
    if (creating) NewThumbnailDialog(onDismiss = { creating = false }) { name, preset, title ->
        app.work.launch("thumb-new", onSuccess = { id: Long -> nav.to(ThumbnailEditorRoute(id)) }) { app.thumbnails.create(name, ThumbDoc.preset(preset, title), null) }
    }
    deleting?.let { t ->
        ConfirmDialog("Delete thumbnail?", "“${t.name}” will be deleted from this phone. Exported copies are not affected.", "Delete", destructive = true,
            onConfirm = { app.work.launch("thumb-del") { app.thumbnails.delete(t) } }, onDismiss = { deleting = null })
    }
}

@Composable
private fun NewThumbnailDialog(onDismiss: () -> Unit, onCreate: (String, String, String) -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var title by rememberSaveable { mutableStateOf("") }
    var preset by rememberSaveable { mutableStateOf("centre") }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("New thumbnail") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Field(name, { name = it }, "Name (for you)")
                Field(title, { title = it }, "Thumbnail text", placeholder = "e.g. HOW BIG IS IT?")
                Text("Layout", style = MaterialTheme.typography.labelLarge)
                ChoiceChips(presets.map { it.first }, preset, { k -> presets.first { it.first == k }.second }, { preset = it })
                Muted("Short text works best: 2–4 words that add to the title rather than repeat it.")
            }
        },
        confirmButton = {
            TextButton(onClick = { onCreate(name.trim().ifBlank { title.trim().ifBlank { "Untitled thumbnail" } }, preset, title.trim()); onDismiss() }) { Text("Create") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

// ---------------------------------------------------------------------------
// Editor state with undo/redo

private class EditorState(initial: ThumbDoc) {
    var doc by mutableStateOf(initial)
        private set
    var selectedId by mutableStateOf<String?>(null)
    var canUndo by mutableStateOf(false)
        private set
    var canRedo by mutableStateOf(false)
        private set
    var revision by mutableLongStateOf(0L)
        private set
    private val undo = ArrayDeque<ThumbDoc>()
    private val redo = ArrayDeque<ThumbDoc>()
    private var lastKey: String? = null
    private var lastAt = 0L

    val selected: ThumbLayer? get() = doc.layers.firstOrNull { it.id == selectedId }

    /** Applies a change. Changes with the same [key] within 1.5 s share one undo step (typing, sliders, dragging). */
    fun change(newDoc: ThumbDoc, key: String? = null) {
        if (newDoc == doc) return
        val now = System.currentTimeMillis()
        if (key == null || key != lastKey || now - lastAt > 1500) {
            undo.addLast(doc)
            if (undo.size > 80) undo.removeFirst()
            redo.clear()
        }
        lastKey = key; lastAt = now
        doc = newDoc
        revision++
        sync()
    }

    fun updateSelected(key: String? = null, f: (ThumbLayer) -> ThumbLayer) {
        val id = selectedId ?: return
        change(doc.update(id, f), key?.let { "$it-$id" })
    }

    fun background(key: String? = null, f: (ThumbBackground) -> ThumbBackground) = change(doc.copy(background = f(doc.background)), key)

    fun add(layer: ThumbLayer) {
        change(doc.copy(layers = doc.layers + layer))
        selectedId = layer.id
    }

    fun undo() {
        val prev = undo.removeLastOrNull() ?: return
        redo.addLast(doc); doc = prev; lastKey = null; revision++; sync()
        if (selected == null) selectedId = null
    }

    fun redo() {
        val next = redo.removeLastOrNull() ?: return
        undo.addLast(doc); doc = next; lastKey = null; revision++; sync()
    }

    private fun sync() { canUndo = undo.isNotEmpty(); canRedo = redo.isNotEmpty() }
}

private enum class PickTarget { LAYER, BACKGROUND, REPLACE }

private val editorTabs = listOf("Layers", "Edit", "Background", "AI")

// ---------------------------------------------------------------------------
// Editor

@Composable
fun ThumbnailEditorScreen(id: Long) {
    val app = LocalApp.current
    val nav = LocalNav.current
    var entity by remember { mutableStateOf<ThumbnailEntity?>(null) }
    var missing by remember { mutableStateOf(false) }
    LaunchedEffect(id) {
        val e = app.thumbnails.get(id)
        if (e == null) missing = true else entity = e
    }
    val e = entity
    if (e == null) {
        ScreenScaffold(title = "Thumbnail", onBack = { nav.back() }) { padding ->
            if (missing) EmptyState(Icons.Outlined.Image, "Thumbnail not found", "It may have been deleted.", Modifier.padding(padding))
        }
        return
    }
    ThumbnailEditor(e)
}

@Composable
private fun ThumbnailEditor(initial: ThumbnailEntity) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val state = remember(initial.id) { EditorState(app.thumbnails.decode(initial)) }
    var name by rememberSaveable { mutableStateOf(initial.name) }
    var savedRevision by remember { mutableLongStateOf(0L) }
    var savedName by remember { mutableStateOf(initial.name) }
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var menu by remember { mutableStateOf(false) }
    var renaming by remember { mutableStateOf(false) }
    var exporting by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    val deleted = remember { mutableStateOf(false) }
    var libraryPicker by remember { mutableStateOf<PickTarget?>(null) }
    var pickTarget by remember { mutableStateOf(PickTarget.LAYER) }
    var showSafe by rememberSaveable { mutableStateOf(true) }
    var showSmall by rememberSaveable { mutableStateOf(false) }

    val dirty = state.revision != savedRevision || name != savedName
    fun save(then: (() -> Unit)? = null) {
        val rev = state.revision
        val doc = state.doc
        val n = name.ifBlank { "Untitled thumbnail" }
        app.work.launch("thumb-save-${initial.id}", "Saving thumbnail", onSuccess = { _: Unit -> savedRevision = rev; savedName = n; then?.invoke() }) {
            app.thumbnails.save(initial, doc, n)
        }
    }
    // Autosave shortly after changes stop, so work is never lost.
    LaunchedEffect(state.revision, name) {
        if (!dirty) return@LaunchedEffect
        delay(2000)
        save()
    }
    val latestDirty by rememberUpdatedState(dirty)
    DisposableEffect(initial.id) {
        onDispose {
            if (latestDirty && !deleted.value) {
                val doc = state.doc
                val n = name.ifBlank { "Untitled thumbnail" }
                app.work.launch("thumb-save-exit-${initial.id}") { app.thumbnails.save(initial, doc, n) }
            }
        }
    }
    BackHandler(enabled = state.selectedId != null) { state.selectedId = null }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) {
            val target = pickTarget
            app.work.launch("thumb-import", "Adding image", onSuccess = { path: String -> applyImage(state, target, path) }) { app.thumbnails.importImage(uri) }
        }
    }
    fun pickPhoto(target: PickTarget) {
        pickTarget = target
        picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
    }

    ScreenScaffold(
        title = name,
        subtitle = if (dirty) "Unsaved changes · saves automatically" else "Saved",
        onBack = { nav.back() },
        actions = {
            IconButton(onClick = { state.undo() }, enabled = state.canUndo) { Icon(Icons.AutoMirrored.Filled.Undo, "Undo") }
            IconButton(onClick = { state.redo() }, enabled = state.canRedo) { Icon(Icons.AutoMirrored.Filled.Redo, "Redo") }
            IconButton(onClick = { exporting = true }) { Icon(Icons.Outlined.FileDownload, "Export") }
            Box {
                IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "More") }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(text = { Text("Save now") }, onClick = { menu = false; save { app.work.message("Saved") } })
                    DropdownMenuItem(text = { Text("Rename") }, onClick = { menu = false; renaming = true })
                    DropdownMenuItem(text = { Text("Duplicate") }, onClick = {
                        menu = false
                        app.work.launch("thumb-dup", onSuccess = { nid: Long -> nav.replace(ThumbnailEditorRoute(nid)) }) {
                            app.thumbnails.save(initial, state.doc, name); app.thumbnails.duplicate(initial.copy(name = name, docJson = app.thumbnails.encode(state.doc)))
                        }
                    })
                    DropdownMenuItem(text = { Text("Delete", color = SpaceColors.Error) }, onClick = { menu = false; confirmDelete = true })
                }
            }
        },
    ) { padding ->
        BoxWithConstraints(Modifier.fillMaxSize().padding(padding)) {
            val wide = maxWidth >= 840.dp
            val canvas: @Composable (Modifier) -> Unit = { m ->
                Column(m) {
                    ThumbCanvas(state, showSafe)
                    Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                        FilterChip(selected = showSafe, onClick = { showSafe = !showSafe }, label = { Text("Safe areas") }, leadingIcon = { Icon(Icons.Outlined.Crop169, null, Modifier.size(16.dp)) })
                        Spacer(Modifier.width(8.dp))
                        FilterChip(selected = showSmall, onClick = { showSmall = !showSmall }, label = { Text("Small preview") })
                        Spacer(Modifier.weight(1f))
                        Muted("${THUMB_WIDTH}×${THUMB_HEIGHT}")
                    }
                    if (showSafe) Muted("Dashed box: YouTube puts the video length here. Keep key text and faces out of it.")
                    if (showSmall) SmallPreview(state.doc)
                }
            }
            val panel: @Composable ColumnScope.() -> Unit = {
                PrimaryScrollableTabRow(selectedTabIndex = tab, containerColor = Color.Transparent, edgePadding = 0.dp) {
                    editorTabs.forEachIndexed { i, t -> Tab(selected = tab == i, onClick = { tab = i }, text = { Text(t, maxLines = 1, softWrap = false) }) }
                }
                Column(Modifier.padding(vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    when (tab) {
                        0 -> LayersPanel(state, onEdit = { tab = 1 }, onAddPhoto = { pickPhoto(PickTarget.LAYER) }, onAddFromLibrary = { libraryPicker = PickTarget.LAYER })
                        1 -> EditPanel(state, onReplaceImage = { pickPhoto(PickTarget.REPLACE) }, onReplaceFromLibrary = { libraryPicker = PickTarget.REPLACE })
                        2 -> BackgroundPanel(state, onPickPhoto = { pickPhoto(PickTarget.BACKGROUND) }, onPickLibrary = { libraryPicker = PickTarget.BACKGROUND })
                        else -> AiPanel(state, initial, name)
                    }
                }
            }
            if (wide) {
                Row(Modifier.fillMaxSize().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    canvas(Modifier.weight(1.4f).verticalScroll(rememberScrollState()))
                    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()), content = panel)
                }
            } else {
                Column(Modifier.fillMaxSize()) {
                    canvas(Modifier.padding(horizontal = 12.dp, vertical = 8.dp))
                    Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp), content = panel)
                }
            }
        }
    }

    if (renaming) TextInputDialog("Rename thumbnail", "Name", initial = name, onConfirm = { name = it.trim().ifBlank { name } }, onDismiss = { renaming = false })
    if (exporting) ExportDialog(state.doc, name, onDismiss = { exporting = false })
    if (confirmDelete) ConfirmDialog("Delete thumbnail?", "“$name” will be deleted from this phone.", "Delete", destructive = true, onConfirm = {
        deleted.value = true
        app.work.launch("thumb-del") { app.thumbnails.delete(initial) }
        nav.back()
    }, onDismiss = { confirmDelete = false })
    libraryPicker?.let { target ->
        LibraryImagePicker(onDismiss = { libraryPicker = null }) { asset ->
            app.work.launch("thumb-import", "Adding image", onSuccess = { path: String -> applyImage(state, target, path) }) {
                withContext(Dispatchers.IO) { app.thumbnails.importFile(File(asset.filePath)) }
            }
        }
    }
}

private fun applyImage(state: EditorState, target: PickTarget, path: String) {
    when (target) {
        PickTarget.LAYER -> state.add(ThumbLayer(type = LayerType.IMAGE, imagePath = path, x = 0.72f, y = 0.55f, width = 0.4f, glow = false))
        PickTarget.REPLACE -> state.updateSelected { it.copy(imagePath = path) }
        PickTarget.BACKGROUND -> state.background { it.copy(kind = BackgroundKind.IMAGE, imagePath = path, vignette = true) }
    }
}

// ---------------------------------------------------------------------------
// Canvas

@Composable
private fun ThumbCanvas(state: EditorState, showSafe: Boolean) {
    val app = LocalApp.current
    val renderer = app.thumbnails.renderer
    var boxSize by remember { mutableStateOf(IntSize.Zero) }
    var preview by remember { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(boxSize) {
        if (boxSize.width <= 0) return@LaunchedEffect
        val w = boxSize.width.coerceIn(320, THUMB_WIDTH)
        val h = w * THUMB_HEIGHT / THUMB_WIDTH
        snapshotFlow { state.doc }.conflate().collect { doc ->
            val bmp: Bitmap = withContext(Dispatchers.Default) { renderer.render(doc, w, h) }
            preview = bmp.asImageBitmap()
        }
    }
    val current by rememberUpdatedState(state)
    Box(
        Modifier
            .fillMaxWidth()
            .aspectRatio(16f / 9f)
            .clip(RoundedCornerShape(8.dp))
            .background(SpaceColors.Navy)
            .border(1.dp, SpaceColors.Outline, RoundedCornerShape(8.dp))
            .onSizeChanged { boxSize = it }
            .semantics { contentDescription = if (preview != null) "Thumbnail canvas" else "Drawing thumbnail" }
            .pointerInput(Unit) {
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false)
                    val st = current
                    val scale = THUMB_WIDTH / size.width.toFloat()
                    val px = down.position.x * scale
                    val py = down.position.y * scale
                    val hit = st.doc.layers.lastOrNull { it.visible && hitTest(renderer.layerSize(it), it, px, py) }
                    val keep = st.selected?.let { hitTest(renderer.layerSize(it), it, px, py) } == true
                    if (!keep) st.selectedId = hit?.id
                    var moved = false
                    var travel = Offset.Zero
                    do {
                        val event = awaitPointerEvent()
                        val sel = st.selected ?: break
                        val pan = event.calculatePan()
                        val zoom = event.calculateZoom()
                        val rot = event.calculateRotation()
                        travel += pan
                        if (!moved && (travel.getDistance() > viewConfiguration.touchSlop || abs(zoom - 1f) > 0.02f || abs(rot) > 1f)) moved = true
                        if (moved) {
                            st.change(
                                st.doc.update(sel.id) {
                                    it.copy(
                                        x = (it.x + pan.x / size.width).coerceIn(-0.2f, 1.2f),
                                        y = (it.y + pan.y / size.height).coerceIn(-0.2f, 1.2f),
                                        scale = (it.scale * zoom).coerceIn(0.15f, 6f),
                                        rotation = ((it.rotation + rot + 540f) % 360f) - 180f,
                                    )
                                },
                                key = "gesture-${sel.id}",
                            )
                            event.changes.forEach { if (it.positionChanged()) it.consume() }
                        }
                    } while (event.changes.any { it.pressed })
                }
            },
    ) {
        preview?.let { Image(it, "Thumbnail preview", Modifier.fillMaxSize(), contentScale = ContentScale.FillBounds) }
        androidx.compose.foundation.Canvas(Modifier.fillMaxSize()) {
            val k = size.width / THUMB_WIDTH
            if (showSafe) {
                // Video length badge sits in the bottom-right corner on YouTube.
                val bw = size.width * 0.17f
                val bh = size.height * 0.13f
                drawRect(Color.White.copy(alpha = 0.7f), topLeft = Offset(size.width - bw - size.width * 0.012f, size.height - bh - size.height * 0.02f), size = Size(bw, bh),
                    style = Stroke(width = 1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f))))
            }
            state.selected?.let { l ->
                val (w, h) = renderer.layerSize(l)
                val cx = l.x * THUMB_WIDTH * k
                val cy = l.y * THUMB_HEIGHT * k
                val sw = w * l.scale * k
                val sh = h * l.scale * k
                translate(cx, cy) {
                    rotate(l.rotation, pivot = Offset.Zero) {
                        drawRect(SpaceColors.Cyan, topLeft = Offset(-sw / 2, -sh / 2), size = Size(sw, sh), style = Stroke(width = 2.dp.toPx()))
                        for (corner in listOf(Offset(-sw / 2, -sh / 2), Offset(sw / 2, -sh / 2), Offset(-sw / 2, sh / 2), Offset(sw / 2, sh / 2))) {
                            drawCircle(SpaceColors.Cyan, radius = 4.dp.toPx(), center = corner)
                        }
                    }
                }
            }
        }
    }
    Muted(if (state.selected != null) "Drag to move · pinch to resize · twist to rotate · tap empty space to deselect" else "Tap text, a photo or a shape to select it.")
}

private fun hitTest(size: Pair<Float, Float>, l: ThumbLayer, px: Float, py: Float): Boolean {
    val dx = px - l.x * THUMB_WIDTH
    val dy = py - l.y * THUMB_HEIGHT
    val rad = Math.toRadians(-l.rotation.toDouble())
    val lx = (dx * cos(rad) - dy * sin(rad)).toFloat() / l.scale
    val ly = (dx * sin(rad) + dy * cos(rad)).toFloat() / l.scale
    val pad = 24f
    return abs(lx) <= size.first / 2 + pad && abs(ly) <= size.second / 2 + pad
}

@Composable
private fun SmallPreview(doc: ThumbDoc) {
    val app = LocalApp.current
    var bmp by remember { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(doc) {
        delay(250)
        bmp = withContext(Dispatchers.Default) { app.thumbnails.renderer.render(doc, 336, 189) }.asImageBitmap()
    }
    Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.Top) {
        Box(Modifier.width(168.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(6.dp)).background(SpaceColors.Navy)) {
            bmp?.let { Image(it, "Small preview", Modifier.fillMaxSize(), contentScale = ContentScale.FillBounds) }
        }
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f)) {
            Text("About the size people see in search and suggested videos on a phone.", style = MaterialTheme.typography.bodySmall)
            Muted("If the text is hard to read here, make it bigger or shorter.")
        }
    }
}

// ---------------------------------------------------------------------------
// Panels

@Composable
private fun LayersPanel(state: EditorState, onEdit: () -> Unit, onAddPhoto: () -> Unit, onAddFromLibrary: () -> Unit) {
    var shapeMenu by remember { mutableStateOf(false) }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BusyButton("Text", false, {
            state.add(ThumbLayer(type = LayerType.TEXT, text = "YOUR TEXT", x = 0.5f, y = 0.5f, fontSize = 100f)); onEdit()
        }, icon = Icons.Outlined.TextFields, style = BtnStyle.TONAL)
        BusyButton("Photo", false, onAddPhoto, icon = Icons.Outlined.PhotoLibrary, style = BtnStyle.TONAL)
        BusyButton("From library", false, onAddFromLibrary, icon = Icons.Outlined.Collections, style = BtnStyle.TONAL)
        Box {
            BusyButton("Shape", false, { shapeMenu = true }, icon = Icons.Outlined.Interests, style = BtnStyle.TONAL)
            DropdownMenu(expanded = shapeMenu, onDismissRequest = { shapeMenu = false }) {
                ShapeKind.entries.forEach { s ->
                    DropdownMenuItem(text = { Text(s.label) }, onClick = {
                        shapeMenu = false
                        val layer = when (s) {
                            ShapeKind.ARROW -> ThumbLayer(type = LayerType.SHAPE, shape = s, x = 0.6f, y = 0.55f, width = 0.22f, height = 0.16f, fillColor = 0xFFEF4444)
                            ShapeKind.CIRCLE -> ThumbLayer(type = LayerType.SHAPE, shape = s, x = 0.7f, y = 0.5f, width = 0.25f, height = 0.44f, fillColor = 0x00000000, borderColor = 0xFFEF4444, borderWidth = 12f)
                            ShapeKind.GLOW -> ThumbLayer(type = LayerType.SHAPE, shape = s, x = 0.7f, y = 0.5f, width = 0.5f, height = 0.8f, fillColor = 0xFF22D3EE, opacity = 0.7f)
                            ShapeKind.LINE -> ThumbLayer(type = LayerType.SHAPE, shape = s, x = 0.5f, y = 0.72f, width = 0.35f, height = 0.02f, fillColor = 0xFF22D3EE)
                            else -> ThumbLayer(type = LayerType.SHAPE, shape = s, x = 0.5f, y = 0.5f, width = 0.3f, height = 0.18f, fillColor = 0xFFF59E0B)
                        }
                        state.add(layer); onEdit()
                    })
                }
            }
        }
    }
    if (state.doc.layers.isEmpty()) Muted("No layers yet. Add text, a photo or a shape.")
    // Top of the list is the front-most layer.
    state.doc.layers.asReversed().forEach { l ->
        val selected = l.id == state.selectedId
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
                .background(if (selected) SpaceColors.Blue.copy(alpha = 0.18f) else SpaceColors.Surface)
                .clickable { state.selectedId = l.id }
                .padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(when (l.type) { LayerType.TEXT -> Icons.Outlined.TextFields; LayerType.IMAGE -> Icons.Outlined.Image; LayerType.SHAPE -> Icons.Outlined.Interests }, null,
                tint = if (selected) SpaceColors.Cyan else SpaceColors.TextMuted, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(l.label, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis,
                color = if (l.visible) SpaceColors.Text else SpaceColors.TextFaint)
            IconButton(onClick = { state.change(state.doc.update(l.id) { it.copy(visible = !it.visible) }) }) {
                Icon(if (l.visible) Icons.Filled.Visibility else Icons.Filled.VisibilityOff, if (l.visible) "Hide" else "Show", Modifier.size(18.dp))
            }
            IconButton(onClick = { state.change(state.doc.move(l.id, 1)) }) { Icon(Icons.Filled.ArrowUpward, "Bring forward", Modifier.size(18.dp)) }
            IconButton(onClick = { state.change(state.doc.move(l.id, -1)) }) { Icon(Icons.Filled.ArrowDownward, "Send backward", Modifier.size(18.dp)) }
            IconButton(onClick = { state.change(state.doc.duplicate(l.id)) }) { Icon(Icons.Filled.ContentCopy, "Duplicate", Modifier.size(18.dp)) }
            IconButton(onClick = { if (selected) state.selectedId = null; state.change(state.doc.remove(l.id)) }) { Icon(Icons.Filled.Delete, "Delete", Modifier.size(18.dp), tint = SpaceColors.Error) }
        }
    }
}

@Composable
private fun EditPanel(state: EditorState, onReplaceImage: () -> Unit, onReplaceFromLibrary: () -> Unit) {
    val l = state.selected
    if (l == null) {
        Muted("Select a layer on the canvas or in Layers to edit it.")
        return
    }
    when (l.type) {
        LayerType.TEXT -> {
            Field(l.text, { t -> state.updateSelected("text") { it.copy(text = t) } }, "Text", singleLine = false, minLines = 2, supporting = "${l.text.split(Regex("\\s+")).count { it.isNotBlank() }} words · new lines break the text")
            Dropdown("Font", ThumbFont.entries.toList(), l.font, { it.label }, { f -> state.updateSelected { it.copy(font = f) } })
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(l.bold, { state.updateSelected { it.copy(bold = !it.bold) } }, { Text("Bold") })
                FilterChip(l.italic, { state.updateSelected { it.copy(italic = !it.italic) } }, { Text("Italic") })
                FilterChip(l.uppercase, { state.updateSelected { it.copy(uppercase = !it.uppercase) } }, { Text("CAPITALS") })
                FilterChip(l.shadow, { state.updateSelected { it.copy(shadow = !it.shadow) } }, { Text("Shadow") })
            }
            ChoiceChips(listOf(-1, 0, 1), l.align, { when (it) { -1 -> "Left"; 1 -> "Right"; else -> "Centre" } }, { a -> state.updateSelected { it.copy(align = a) } })
            SliderRow("Size", l.fontSize, 30f..360f, { "${it.toInt()} px" }) { v -> state.updateSelected("size") { it.copy(fontSize = v) } }
            SliderRow("Wrap width", l.maxWidth, 0.15f..1f, { "${(it * 100).toInt()}%" }) { v -> state.updateSelected("wrap") { it.copy(maxWidth = v) } }
            SliderRow("Letter spacing", l.letterSpacing, -0.05f..0.4f, { "%.2f".format(it) }) { v -> state.updateSelected("spacing") { it.copy(letterSpacing = v) } }
            ColorRow("Text colour", l.color) { c -> state.updateSelected { it.copy(color = c ?: it.color) } }
            ColorRow("Outline", l.outlineColor) { c -> state.updateSelected { it.copy(outlineColor = c ?: it.outlineColor) } }
            SliderRow("Outline width", l.outlineWidth, 0f..36f, { "${it.toInt()} px" }) { v -> state.updateSelected("outline") { it.copy(outlineWidth = v) } }
            ColorRow("Highlight box", l.highlightColor, allowNone = true) { c -> state.updateSelected { it.copy(highlightColor = c) } }
        }
        LayerType.IMAGE -> {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                BusyButton("Replace photo", false, onReplaceImage, icon = Icons.Outlined.PhotoLibrary, style = BtnStyle.TONAL)
                BusyButton("From library", false, onReplaceFromLibrary, icon = Icons.Outlined.Collections, style = BtnStyle.TEXT)
            }
            SliderRow("Width", l.width, 0.05f..1.2f, { "${(it * 100).toInt()}%" }) { v -> state.updateSelected("width") { it.copy(width = v) } }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(l.circleCrop, { state.updateSelected { it.copy(circleCrop = !it.circleCrop) } }, { Text("Circle crop") })
                FilterChip(l.glow, { state.updateSelected { it.copy(glow = !it.glow) } }, { Text("Glow") })
            }
            ColorRow("Border", l.borderColor, allowNone = true) { c -> state.updateSelected { it.copy(borderColor = c, borderWidth = if (c != null && it.borderWidth == 0f) 8f else it.borderWidth) } }
            if (l.borderColor != null) SliderRow("Border width", l.borderWidth, 0f..40f, { "${it.toInt()} px" }) { v -> state.updateSelected("border") { it.copy(borderWidth = v) } }
        }
        LayerType.SHAPE -> {
            Dropdown("Shape", ShapeKind.entries.toList(), l.shape, { it.label }, { s -> state.updateSelected { it.copy(shape = s) } })
            ColorRow("Fill", l.fillColor, allowNone = l.shape == ShapeKind.CIRCLE || l.shape == ShapeKind.RECT || l.shape == ShapeKind.ROUNDED) { c -> state.updateSelected { it.copy(fillColor = c ?: 0x00000000) } }
            SliderRow("Width", l.width, 0.02f..1.2f, { "${(it * 100).toInt()}%" }) { v -> state.updateSelected("w") { it.copy(width = v) } }
            SliderRow("Height", l.height, 0.01f..1.2f, { "${(it * 100).toInt()}%" }) { v -> state.updateSelected("h") { it.copy(height = v) } }
            ColorRow("Border", l.borderColor, allowNone = true) { c -> state.updateSelected { it.copy(borderColor = c, borderWidth = if (c != null && it.borderWidth == 0f) 8f else it.borderWidth) } }
            if (l.borderColor != null) SliderRow("Border width", l.borderWidth, 0f..40f, { "${it.toInt()} px" }) { v -> state.updateSelected("border") { it.copy(borderWidth = v) } }
        }
    }
    SectionTitle("Position")
    SliderRow("Opacity", l.opacity, 0.05f..1f, { "${(it * 100).toInt()}%" }) { v -> state.updateSelected("opacity") { it.copy(opacity = v) } }
    SliderRow("Rotation", l.rotation, -180f..180f, { "${it.toInt()}°" }) { v -> state.updateSelected("rotation") { it.copy(rotation = v) } }
    SliderRow("Scale", l.scale, 0.15f..4f, { "×%.2f".format(it) }) { v -> state.updateSelected("scale") { it.copy(scale = v) } }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        BusyButton("Centre", false, { state.updateSelected { it.copy(x = 0.5f, y = 0.5f) } }, icon = Icons.Outlined.CenterFocusStrong, style = BtnStyle.TEXT)
        BusyButton("Centre across", false, { state.updateSelected { it.copy(x = 0.5f) } }, style = BtnStyle.TEXT)
        BusyButton("Straighten", false, { state.updateSelected { it.copy(rotation = 0f) } }, style = BtnStyle.TEXT)
        BusyButton("Reset size", false, { state.updateSelected { it.copy(scale = 1f) } }, style = BtnStyle.TEXT)
    }
}

@Composable
private fun BackgroundPanel(state: EditorState, onPickPhoto: () -> Unit, onPickLibrary: () -> Unit) {
    val app = LocalApp.current
    val bg = state.doc.background
    ChoiceChips(BackgroundKind.entries.toList(), bg.kind, {
        when (it) { BackgroundKind.TEMPLATE -> "Space template"; BackgroundKind.GRADIENT -> "Gradient"; BackgroundKind.SOLID -> "Colour"; BackgroundKind.IMAGE -> "Photo" }
    }, { k -> state.background { it.copy(kind = k) } })
    when (bg.kind) {
        BackgroundKind.TEMPLATE -> {
            TemplateGrid(bg.template, bg.seed, bg.hue) { t -> state.background { it.copy(template = t) } }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                BusyButton("Shuffle stars", false, { state.background { it.copy(seed = (1..99999).random()) } }, icon = Icons.Outlined.Shuffle, style = BtnStyle.TONAL)
            }
            SliderRow("Colour shift", bg.hue, -180f..180f, { "${it.toInt()}°" }) { v -> state.background("hue") { it.copy(hue = v) } }
        }
        BackgroundKind.GRADIENT -> {
            ColorRow("From", bg.color1) { c -> state.background { it.copy(color1 = c ?: it.color1) } }
            ColorRow("To", bg.color2) { c -> state.background { it.copy(color2 = c ?: it.color2) } }
            SliderRow("Angle", bg.angle, 0f..360f, { "${it.toInt()}°" }) { v -> state.background("angle") { it.copy(angle = v) } }
        }
        BackgroundKind.SOLID -> ColorRow("Colour", bg.color1) { c -> state.background { it.copy(color1 = c ?: it.color1) } }
        BackgroundKind.IMAGE -> {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                BusyButton(if (bg.imagePath == null) "Choose photo" else "Change photo", false, onPickPhoto, icon = Icons.Outlined.PhotoLibrary, style = BtnStyle.TONAL)
                BusyButton("From library", false, onPickLibrary, icon = Icons.Outlined.Collections, style = BtnStyle.TEXT)
            }
            if (bg.imagePath == null) Muted("Pick a photo, a screenshot from your footage or an AI image from the AI tab. It fills the frame and is cropped to 16:9.")
        }
    }
    SliderRow("Darken", bg.dim, 0f..0.85f, { "${(it * 100).toInt()}%" }) { v -> state.background("dim") { it.copy(dim = v) } }
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text("Vignette (darker edges)", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Switch(bg.vignette, { v -> state.background { it.copy(vignette = v) } })
    }
    Muted("Darken and vignette help white text stand out on busy backgrounds.")
}

@Composable
private fun TemplateGrid(selected: SpaceTemplate, seed: Int, hue: Float, onSelect: (SpaceTemplate) -> Unit) {
    val app = LocalApp.current
    val previews = remember { mutableStateOf<Map<SpaceTemplate, ImageBitmap>>(emptyMap()) }
    LaunchedEffect(seed, hue) {
        val map = withContext(Dispatchers.Default) {
            SpaceTemplate.entries.associateWith { t ->
                app.thumbnails.renderer.render(ThumbDoc(background = ThumbBackground(kind = BackgroundKind.TEMPLATE, template = t, seed = seed, hue = hue, vignette = false)), 240, 135).asImageBitmap()
            }
        }
        previews.value = map
    }
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        SpaceTemplate.entries.forEach { t ->
            Column(Modifier.width(120.dp).clip(RoundedCornerShape(10.dp)).clickable { onSelect(t) }) {
                Box(
                    Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(10.dp)).background(SpaceColors.Navy)
                        .border(if (t == selected) 2.dp else 1.dp, if (t == selected) SpaceColors.Cyan else SpaceColors.Outline, RoundedCornerShape(10.dp)),
                ) {
                    previews.value[t]?.let { Image(it, t.label, Modifier.fillMaxSize(), contentScale = ContentScale.Crop) }
                    if (t == selected) Icon(Icons.Filled.Check, null, tint = SpaceColors.Cyan, modifier = Modifier.align(Alignment.TopEnd).padding(4.dp).size(18.dp))
                }
                Text(t.label, style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(4.dp), maxLines = 1)
            }
        }
    }
}

@Composable
private fun AiPanel(state: EditorState, entity: ThumbnailEntity, name: String) {
    val app = LocalApp.current
    val nav = LocalNav.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val settings by app.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val running by app.work.running.collectAsStateWithLifecycle()
    val results by app.work.results.collectAsStateWithLifecycle()
    var videoTitle by rememberSaveable { mutableStateOf(name) }
    var idea by rememberSaveable { mutableStateOf("") }
    val ideasKey = "thumb-ideas-${entity.id}"
    val ideas = results[ideasKey]?.lines()?.map { it.trim().trim('"', '-', '•', ' ').replace(Regex("^\\d+[.)]\\s*"), "") }?.filter { it.isNotBlank() && it.length <= 60 }.orEmpty()

    SectionTitle("Text ideas")
    if (!conn.signedIn || (!conn.chatGptReady && !conn.claudeReady)) {
        NeedsSetupCard("Connect ChatGPT or Claude", "Text ideas come from ChatGPT or Claude through your backend, which needs an OpenAI or Anthropic API key.", "Open settings", { nav.to(SettingsRoute) })
    } else {
        Field(videoTitle, { videoTitle = it }, "Video title")
        AgentButtons("Ideas from", busy = { running.containsKey("$ideasKey-${it.name}") }, enabled = { a -> if (a.name == "CHATGPT") conn.chatGptReady else conn.claudeReady }, onClick = { a ->
            app.work.launch("$ideasKey-${a.name}", "${a.label} is thinking of thumbnail text", onSuccess = { t: String -> app.work.putResult(ideasKey, t) }) {
                app.ai.single(a, Prompts.thumbnailTextRequest(videoTitle.ifBlank { name })).text
            }
        })
        if (ideas.isNotEmpty()) {
            Muted(if (state.selected?.type == LayerType.TEXT) "Tap an idea to put it in the selected text." else "Tap an idea to add it as a new text layer.")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                ideas.forEach { t ->
                    FilterChip(false, {
                        if (state.selected?.type == LayerType.TEXT) state.updateSelected { it.copy(text = t) }
                        else state.add(ThumbLayer(type = LayerType.TEXT, text = t, fontSize = 110f, maxWidth = 0.7f))
                    }, { Text(t) })
                }
            }
        }
    }

    SectionTitle("AI background image")
    when {
        !conn.signedIn || !conn.chatGptReady -> NeedsSetupCard(
            "Needs an OpenAI API key",
            "AI backgrounds are made with OpenAI's image model through your backend. This needs an OpenAI API account with billing (separate from a ChatGPT Plus subscription). Each image is charged to that account.",
            "Open settings", { nav.to(SettingsRoute) },
        )
        else -> {
            Field(idea, { idea = it }, "Describe the scene", singleLine = false, minLines = 2, placeholder = "e.g. A lonely rogue planet drifting past a glowing nebula")
            Muted("The prompt asks for no text in the image and space on the left for your title. The image is also saved to your media library.")
            val key = "thumb-aibg-${entity.id}"
            BusyButton("Generate background", running.containsKey(key), {
                app.work.launch(key, "Generating background image", success = "Background ready", onSuccess = { path: String ->
                    state.background { it.copy(kind = BackgroundKind.IMAGE, imagePath = path, vignette = true) }
                }) {
                    val assetId = app.media.image(Prompts.thumbnailImagePrompt(idea.trim(), settings.channelName), "1536x1024", "high")
                    val asset = app.media.asset(assetId) ?: error("The image was not saved.")
                    withContext(Dispatchers.IO) { app.thumbnails.importFile(File(asset.filePath)) }
                }
            }, enabled = idea.isNotBlank(), icon = Icons.Outlined.AutoAwesome)
        }
    }
}

// ---------------------------------------------------------------------------
// Controls

private val swatches = listOf(
    0xFFFFFFFF, 0xFF000000, 0xFFFFD400, 0xFFF59E0B, 0xFFFF7A00, 0xFFEF4444, 0xFFEC4899,
    0xFF8B5CF6, 0xFF3D7BFF, 0xFF22D3EE, 0xFF34D399, 0xFF0A1030, 0xFF9AA6D6,
)

@Composable
private fun ColorRow(label: String, value: Long?, allowNone: Boolean = false, onChange: (Long?) -> Unit) {
    var custom by remember { mutableStateOf(false) }
    Column {
        Text(label, style = MaterialTheme.typography.labelLarge, color = SpaceColors.TextMuted)
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
            if (allowNone) {
                Box(
                    Modifier.size(32.dp).clip(CircleShape).background(SpaceColors.Surface)
                        .border(if (value == null || value == 0L) 2.dp else 1.dp, if (value == null || value == 0L) SpaceColors.Cyan else SpaceColors.Outline, CircleShape)
                        .clickable { onChange(null) },
                    contentAlignment = Alignment.Center,
                ) { Text("—", color = SpaceColors.TextMuted) }
            }
            swatches.forEach { c ->
                val sel = value == c
                Box(
                    Modifier.size(32.dp).clip(CircleShape).background(Color(c))
                        .border(if (sel) 3.dp else 1.dp, if (sel) SpaceColors.Cyan else SpaceColors.Outline, CircleShape)
                        .clickable { onChange(c) },
                )
            }
            TextButton(onClick = { custom = true }) { Text("Hex…") }
        }
    }
    if (custom) {
        TextInputDialog(
            "Custom colour", "Hex colour, e.g. #FFD400",
            initial = value?.let { "#%06X".format(it and 0xFFFFFF) } ?: "#",
            onConfirm = { t -> parseHex(t)?.let(onChange) },
            onDismiss = { custom = false },
        )
    }
}

private fun parseHex(text: String): Long? {
    val h = text.trim().removePrefix("#")
    return when (h.length) {
        6 -> h.toLongOrNull(16)?.let { it or 0xFF000000 }
        8 -> h.toLongOrNull(16)
        3 -> h.map { "$it$it" }.joinToString("").toLongOrNull(16)?.let { it or 0xFF000000 }
        else -> null
    }
}

@Composable
private fun SliderRow(label: String, value: Float, range: ClosedFloatingPointRange<Float>, format: (Float) -> String, onChange: (Float) -> Unit) {
    Column {
        Row {
            Text(label, style = MaterialTheme.typography.labelLarge, color = SpaceColors.TextMuted, modifier = Modifier.weight(1f))
            Text(format(value), style = MaterialTheme.typography.labelLarge, color = SpaceColors.Text)
        }
        Slider(value.coerceIn(range), onChange, valueRange = range, colors = SliderDefaults.colors(thumbColor = SpaceColors.Cyan, activeTrackColor = SpaceColors.Blue))
    }
}

// ---------------------------------------------------------------------------
// Library picker and export

@Composable
private fun LibraryImagePicker(onDismiss: () -> Unit, onPick: (MediaAssetEntity) -> Unit) {
    val app = LocalApp.current
    val assets by remember { app.media.observeAssets() }.collectAsStateWithLifecycle(emptyList())
    val images = assets.filter { it.type == MediaType.IMAGE && File(it.filePath).exists() }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Images in your library") },
        text = {
            if (images.isEmpty()) Muted("No images yet. Generate one in Voice & media → Images, or import one there.")
            else LazyColumn(Modifier.heightIn(max = 420.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(images, key = { it.id }) { a ->
                    Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { onPick(a); onDismiss() }.padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
                        RemoteImage(a.filePath, a.title, Modifier.width(96.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(6.dp)))
                        Spacer(Modifier.width(10.dp))
                        Text(a.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Close") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
}

@Composable
private fun ExportDialog(doc: ThumbDoc, name: String, onDismiss: () -> Unit) {
    val app = LocalApp.current
    val context = LocalContext.current
    val conn by app.connection.state.collectAsStateWithLifecycle()
    val running by app.work.running.collectAsStateWithLifecycle()
    var format by rememberSaveable { mutableStateOf(ExportFormat.JPEG) }
    var quality by rememberSaveable { mutableIntStateOf(92) }
    var exported by remember { mutableStateOf<ExportedImage?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var pickVideo by remember { mutableStateOf(false) }
    LaunchedEffect(format, quality) {
        exported = null; error = null
        delay(150)
        runCatching { app.thumbnails.export(doc, format, quality) }.onSuccess { exported = it }.onFailure { error = it.message }
    }
    val fileName = name.replace(Regex("[^A-Za-z0-9 _-]"), "").trim().ifBlank { "thumbnail" }.replace(' ', '_') + "." + format.ext
    val savePng = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("image/png")) { uri ->
        val img = exported
        if (uri != null && img != null) app.work.launch("thumb-saveas", success = "Saved") { app.exporter.writeTo(uri, img.bytes) }
    }
    val saveJpeg = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("image/jpeg")) { uri ->
        val img = exported
        if (uri != null && img != null) app.work.launch("thumb-saveas", success = "Saved") { app.exporter.writeTo(uri, img.bytes) }
    }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Export thumbnail") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                ChoiceChips(ExportFormat.entries.toList(), format, { if (it == ExportFormat.PNG) "PNG (lossless)" else "JPEG (smaller)" }, { format = it })
                if (format == ExportFormat.JPEG) SliderRow("Quality", quality.toFloat(), 60f..100f, { "${it.toInt()}" }) { quality = it.toInt() }
                val img = exported
                when {
                    error != null -> ErrorNote(error ?: "")
                    img == null -> Muted("Preparing 1280×720 image…")
                    else -> {
                        Text("1280×720 · ${img.sizeKb} KB", fontWeight = FontWeight.Medium)
                        if (img.overYouTubeLimit) ErrorNote("YouTube only accepts thumbnails up to 2 MB. Choose JPEG or lower the quality.")
                    }
                }
                val ready = img != null
                if (app.exporter.canSaveToCollections) {
                    BusyButton("Save to Pictures", running.containsKey("thumb-gallery"), {
                        val bytes = img?.bytes ?: return@BusyButton
                        app.work.launch("thumb-gallery", onSuccess = { where: String -> app.work.message("Saved to $where") }) { app.exporter.saveToCollection(fileName, format.mime, bytes) }
                    }, enabled = ready, modifier = Modifier.fillMaxWidth())
                }
                BusyButton("Save as…", false, { if (format == ExportFormat.PNG) savePng.launch(fileName) else saveJpeg.launch(fileName) }, enabled = ready, style = BtnStyle.TONAL, modifier = Modifier.fillMaxWidth())
                BusyButton("Share", false, {
                    val bytes = img?.bytes ?: return@BusyButton
                    val f = app.exporter.cacheFile(fileName, bytes)
                    context.startActivity(app.exporter.shareIntent(f, format.mime, name))
                }, enabled = ready, style = BtnStyle.TONAL, modifier = Modifier.fillMaxWidth())
                SectionTitle("Set on a YouTube video")
                when {
                    !conn.youtubeConnected -> Muted("Connect your channel in the Channel tab to upload thumbnails straight to a video.")
                    else -> {
                        Muted("Replaces the video's current thumbnail. YouTube only allows custom thumbnails on verified channels.")
                        BusyButton("Choose video…", running.keys.any { it.startsWith("thumb-yt-") }, {
                            if (!conn.youtubeWrite) app.work.emit(UiMessage("Setting thumbnails needs permission to edit your videos.", youtubeWrite = true))
                            else pickVideo = true
                        }, enabled = ready && img?.overYouTubeLimit == false, style = BtnStyle.OUTLINED, modifier = Modifier.fillMaxWidth())
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Done") } },
        containerColor = SpaceColors.SurfaceHigh,
    )
    if (pickVideo) {
        val videos by remember { app.channel.observeVideos() }.collectAsStateWithLifecycle(null)
        var confirm by remember { mutableStateOf<Pair<String, String>?>(null) }
        AlertDialog(
            onDismissRequest = { pickVideo = false },
            title = { Text("Choose a video") },
            text = {
                val list = videos?.value?.videos.orEmpty()
                if (list.isEmpty()) Muted("No videos loaded yet. Open the Channel tab to load your videos.")
                else LazyColumn(Modifier.heightIn(max = 420.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(list, key = { it.id }) { v ->
                        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).clickable { confirm = v.id to v.title }.padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
                            RemoteImage(v.thumbnailUrl, v.title, Modifier.width(96.dp).aspectRatio(16f / 9f).clip(RoundedCornerShape(6.dp)))
                            Spacer(Modifier.width(10.dp))
                            Text(v.title, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { pickVideo = false }) { Text("Cancel") } },
            containerColor = SpaceColors.SurfaceHigh,
        )
        confirm?.let { (vid, title) ->
            ConfirmDialog("Replace this video's thumbnail?", "“$title” will show your new thumbnail on YouTube straight away.", "Replace", onConfirm = {
                val img = exported ?: return@ConfirmDialog
                pickVideo = false
                app.work.launch("thumb-yt-$vid", "Uploading thumbnail", success = "Thumbnail updated on YouTube") { app.channel.setThumbnail(vid, img.bytes, img.format.mime) }
            }, onDismiss = { confirm = null })
        }
    }
}
