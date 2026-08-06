# Karaoke WiFi Controller

A WiFi-enabled controller for managing karaoke systems remotely with TypeScript and modern web technologies.

## Description

This project provides a comprehensive solution for controlling karaoke systems over WiFi, enabling users to manage playback, queue, and other karaoke functions wirelessly. Built with TypeScript, it offers a robust and maintainable codebase for karaoke system control.

## Features

- 🌐 **WiFi Connectivity** - Control your karaoke system from anywhere on your network
- 🎮 **Intuitive Control Interface** - User-friendly controls for managing playback and queues
- ⚡ **Real-time Communication** - Instant responsiveness with live updates
- 📱 **Web-Based** - Access from any device with a web browser
- 🔧 **TypeScript** - Type-safe and maintainable code

## Tech Stack

- **Language:** TypeScript
- **License:** Apache License 2.0

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- WiFi-enabled karaoke system or compatible device

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/emmymocular-afk/karaoke-wifi-controller.git
   cd karaoke-wifi-controller
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables (if needed):
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

## Usage

To start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000` (or the configured port).

### Building for Production

```bash
npm run build
npm start
```

## Project Structure

```
karaoke-wifi-controller/
├── karaoke-wi-fi-controller/  # AI Studio application
├── src/                        # TypeScript source code
├── README.md                   # This file
└── LICENSE                     # Apache 2.0 License
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. When contributing, please:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the **Apache License 2.0** - see the [LICENSE](LICENSE) file for details.

## Support

For issues, questions, or suggestions, please open an issue on the [GitHub Issues page](https://github.com/emmymocular-afk/karaoke-wifi-controller/issues).

## Troubleshooting

If you encounter any problems:

1. **WiFi Connection Issues** - Ensure your device is on the same network as the karaoke system
2. **Dependencies Not Installing** - Try clearing npm cache: `npm cache clean --force`
3. **Port Already in Use** - Change the port in your configuration or kill the process using that port

---

**Made with ❤️ by [emmymocular-afk](https://github.com/emmymocular-afk)**
