package com.spacetoscale.creatorteam.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val scheme = darkColorScheme(
    primary = SpaceColors.Blue,
    onPrimary = SpaceColors.Text,
    primaryContainer = SpaceColors.SurfaceHigh,
    onPrimaryContainer = SpaceColors.Text,
    secondary = SpaceColors.Purple,
    onSecondary = SpaceColors.Text,
    secondaryContainer = Color2.purpleContainer,
    onSecondaryContainer = SpaceColors.Text,
    tertiary = SpaceColors.Cyan,
    onTertiary = SpaceColors.Black,
    background = SpaceColors.Black,
    onBackground = SpaceColors.Text,
    surface = SpaceColors.Surface,
    onSurface = SpaceColors.Text,
    surfaceVariant = SpaceColors.SurfaceHigh,
    onSurfaceVariant = SpaceColors.TextMuted,
    surfaceContainerLowest = SpaceColors.Black,
    surfaceContainerLow = SpaceColors.Navy,
    surfaceContainer = SpaceColors.Surface,
    surfaceContainerHigh = SpaceColors.SurfaceHigh,
    surfaceContainerHighest = SpaceColors.NavyLight,
    outline = SpaceColors.Outline,
    outlineVariant = SpaceColors.Outline.copy(alpha = 0.6f),
    error = SpaceColors.Error,
    onError = SpaceColors.Black,
    inverseSurface = SpaceColors.Text,
    inverseOnSurface = SpaceColors.Black,
)

private object Color2 {
    val purpleContainer = androidx.compose.ui.graphics.Color(0xFF2B1F5C)
}

private val shapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

@Composable
fun CreatorTeamTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = scheme, typography = AppTypography, shapes = shapes) {
        // Screens sit on a transparent background, so give text a light default colour everywhere.
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.material3.LocalContentColor provides scheme.onBackground,
            content = content,
        )
    }
}
