# Snake Game

A classic arcade-style Snake game built with vanilla HTML5, CSS3, and JavaScript (ES6+). Features smooth animations, particle effects, touch controls, and persistent high scores.

## Features

- **Classic Gameplay** - Navigate the snake to eat food and grow longer
- **Smooth Animations** - 60fps game loop with requestAnimationFrame
- **Particle Effects** - Visual feedback when eating food or game over
- **Touch Controls** - Swipe gestures and on-screen buttons for mobile
- **Keyboard Support** - Arrow keys, WASD, and Space to pause
- **Persistent High Score** - Saved to localStorage across sessions
- **Customizable Settings**:
  - Grid size (Small/Medium/Large)
  - Game speed (Slow/Normal/Fast/Insane)
  - Wall wrapping toggle
  - Grid lines toggle
  - Particle effects toggle
  - Reduced motion support
- **Dark/Light Theme** - Automatic detection with manual toggle
- **Responsive Design** - Works on desktop and mobile
- **Accessibility** - ARIA labels, semantic HTML, keyboard navigation

## Demo

Open `index.html` in a browser to play.

## Controls

| Action | Keyboard | Touch |
|--------|----------|-------|
| Move Up | ↑ / W | Swipe Up / ▲ Button |
| Move Down | ↓ / S | Swipe Down / ▼ Button |
| Move Left | ← / A | Swipe Left / ◄ Button |
| Move Right | → / D | Swipe Right / ► Button |
| Pause/Resume | Space | Pause Button |

## Project Structure

```
snake-game/
├── index.html      # Main HTML structure
├── styles.css      # Complete styling with CSS variables
├── script.js       # Game logic and rendering
└── README.md       # This file
```

## Technical Details

### Game Loop
Uses `requestAnimationFrame` with a fixed timestep for consistent game speed across devices.

### Rendering
- HTML5 Canvas for high-performance 2D rendering
- Smooth snake segments with rounded corners
- Pulsing food animation with radial gradient
- Dynamic eye tracking based on movement direction

### State Management
Centralized state object containing:
- Game state (running, paused, gameOver)
- Snake position and direction
- Food position
- Score, high score, level
- Particles array
- Settings object

### Persistence
- High score saved to `localStorage` (`snake_high_score`)
- Settings saved to `localStorage` (`snake_settings`)

### Settings
All settings are persisted and applied immediately:

| Setting | Options | Default |
|---------|---------|---------|
| Grid Size | Small (25), Medium (20), Large (15) | Medium |
| Speed | Slow (180ms), Normal (120ms), Fast (80ms), Insane (50ms) | Normal |
| Wall Wrapping | On/Off | Off |
| Show Grid | On/Off | On |
| Particle Effects | On/Off | On |
| Reduced Motion | On/Off | Follows system preference |

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

Requires: `localStorage`, `requestAnimationFrame`, `Canvas API`, `CSS Variables`

## Accessibility

- Semantic HTML5 elements
- ARIA labels on all interactive elements
- Focus indicators for keyboard navigation
- Respects `prefers-reduced-motion`
- High contrast mode support
- Screen reader announcements for score changes

## Customization

### Themes
CSS variables in `:root` and `[data-theme="dark"]` control all colors:
- `--snake-head`, `--snake-body`, `--snake-tail` - Snake gradient colors
- `--food-color`, `--food-glow` - Food appearance
- `--bg-primary`, `--bg-secondary`, `--bg-tertiary` - Background layers
- `--accent-primary` - Primary action color

### Grid & Speed
Modify `GRID_PRESETS` and `SPEED_PRESETS` in `script.js` to add new options.

## Development

No build step required. Simply open `index.html` in a browser.

For local development with live reload:
```bash
npx serve .
# or
python -m http.server
```

## License

MIT License - Feel free to use and modify for your own projects.