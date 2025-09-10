# Book Video Player Plugin

A customizable and reusable video player plugin built on top of Plyr.js with Turkish localization, interactive markers, advanced caption settings, and responsive design.

## Features

- 🎯 **Interactive Markers**: Add clickable markers at specific timestamps
- 🎨 **Advanced Caption Customization**: Size, color, and background color settings
- 📱 **Responsive Design**: Optimized for both mobile and desktop
- ⌨️ **Keyboard Shortcuts**: Space, arrows, F for fullscreen, M for mute
- 🌐 **Turkish Localization**: Fully localized interface
- ⚡ **Fast Forward/Rewind**: 10-second skip controls
- 🎬 **Custom Subject/Subtitle**: Display video title and description
- 📋 **Topic List**: Customizable topic navigation

## Quick Start

### 1. Include Required Files

```html
<!DOCTYPE html>
<html>
<head>
    <!-- Plyr CSS -->
    <link rel="stylesheet" href="https://cdn.plyr.io/3.7.8/plyr.css" />
    <!-- Plugin CSS -->
    <link rel="stylesheet" href="plyr/book-video-player.css" />
</head>
<body>
    <!-- Video element -->
    <video id="player" data-poster="poster.jpg">
        <source src="video.mp4" type="video/mp4">
        <track kind="subtitles" label="Türkçe" src="subtitles.vtt" srclang="tr" default>
    </video>

    <!-- Plyr JS -->
    <script src="https://cdn.plyr.io/3.7.8/plyr.polyfilled.js"></script>
    <!-- Plugin JS -->
    <script src="plyr/book-video-player-plugin.js"></script>
</body>
</html>
```

### 2. Initialize the Player

```javascript
document.addEventListener("DOMContentLoaded", function () {
    const player = new BookVideoPlayer('#player', {
        subject: "Video Title",
        subTopic: "Video Description",
        applications: [
            {
                actionFx: function (marker) {
                    alert(`Reached: ${marker.label}`);
                },
                pauseOnTime: true,
                marker: {
                    time: 30, // seconds
                    label: "First Marker",
                },
            }
        ],
        onTopicListClick: function() {
            console.log("Topic list clicked");
        }
    });
});
```

## Configuration Options

### Basic Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `subject` | String | "Video Title" | Main video title |
| `subTopic` | String | "Video Description" | Video subtitle/description |
| `pauseOnApplication` | Boolean | `true` | Pause video when reaching markers |

### Applications (Interactive Markers)

```javascript
applications: [
    {
        actionFx: function(marker) {
            // Your custom action when marker is reached
            console.log("Marker reached:", marker);
        },
        pauseOnTime: true, // Whether to pause video
        marker: {
            time: 30, // Time in seconds
            label: "Marker Label"
        }
    }
]
```

### Event Handlers

```javascript
{
    onTopicListClick: function() {
        // Handle topic list button click
        // Show modal, navigate, etc.
    }
}
```

### Plyr Options Override

```javascript
{
    plyrOptions: {
        speed: { selected: 1, options: [0.5, 0.75, 1, 1.25, 1.5, 2] },
        quality: { default: 720, options: [1080, 720, 480] },
        // Any other Plyr.js options
    }
}
```

## Advanced Usage

### Programmatic Control

```javascript
// Get the player instance
const playerInstance = new BookVideoPlayer('#player', config);

// Access the underlying Plyr player
playerInstance.init().then((plyrPlayer) => {
    // Control playback
    plyrPlayer.play();
    plyrPlayer.pause();
    plyrPlayer.currentTime = 60;
    
    // Enter fullscreen
    plyrPlayer.fullscreen.enter();
});

// Use plugin methods
const duration = playerInstance.getDuration();
const durationFormatted = playerInstance.getDurationTime();
```

### External Toggle Play Function

The plugin provides a global `togglePlay()` function for external use:

```html
<div onclick="togglePlay(event);">Click to play/pause</div>
```

### Responsive Layouts

The plugin automatically adapts to different screen sizes:

- **Desktop** (>500px): Full controls with topic list button in control bar
- **Mobile** (≤500px): Compact layout with floating buttons and top menu

### Caption Customization

Users can customize captions through the settings menu:
- **Size**: 25% to 300%
- **Text Color**: 8 predefined colors
- **Background Color**: 8 predefined colors

Settings are automatically saved to localStorage.

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Play/Pause |
| ← → | Rewind/Fast Forward (10s) |
| ↑ ↓ | Volume Up/Down |
| F | Toggle Fullscreen |
| M | Toggle Mute |
| Esc | Exit Fullscreen |

## CSS Customization

You can override the default styles by modifying `book-video-player.css` or adding your own CSS:

```css
/* Custom player frame */
.desktop-frame {
    max-width: 1200px;
    margin: 0 auto;
}

/* Custom subject styling */
.player_subject {
    font-size: 24px;
    color: white;
}

/* Custom fast forward/rewind areas */
.fast-forward-area,
.fast-rewind-area {
    /* Your custom styles */
}
```

## API Reference

### Constructor

```javascript
new BookVideoPlayer(selector, options)
```

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `init()` | Promise<Plyr> | Initialize the player |
| `getPlayer()` | Plyr | Get the Plyr instance |
| `getDuration()` | Number | Get video duration in seconds |
| `getDurationTime()` | String | Get formatted duration (HH:MM:SS) |
| `togglePlay(event)` | void | Toggle play/pause |
| `destroy()` | void | Clean up and destroy player |

### Events

The plugin uses standard Plyr events. You can listen to them on the Plyr instance:

```javascript
playerInstance.init().then((plyr) => {
    plyr.on('play', () => console.log('Playing'));
    plyr.on('pause', () => console.log('Paused'));
    plyr.on('timeupdate', (e) => console.log('Time:', e.detail.plyr.currentTime));
});
```

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Dependencies

- [Plyr.js](https://plyr.io/) 3.7.8+

## License

This plugin is provided as-is for educational and development purposes.
