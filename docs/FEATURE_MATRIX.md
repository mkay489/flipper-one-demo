# Feature matrix

This matrix maps the publicly documented capabilities of the Flipper One
platform (official docs, dev logs, app catalog, repositories and campaign
material available in December 2026) to what Flipper One Demo simulates.
Flipper One Demo is **not** the real product and is not affiliated with
Flipper Devices. All data here is mock data. All artwork is original procedural
work except the credited MIT-licensed device render and the documented
official desktop wallpaper mark (see [LEGAL.md](LEGAL.md)).

Status legend:

- **Full** — interactive simulation covering the main user flow.
- **Partial** — represented with a simplified view or a subset of states.
- **Info** — documented in text/spec readouts, no separate interactive flow.
- **Planned** — publicly listed as planned/optional/prototype; not simulated
  or only referenced.

Official labels mean “announced, documented or demonstrated on a prototype,”
not “shipped”. Flipper One had not shipped at the time of research; hardware
and software were still pre-production.

## 1. Hardware capabilities

| Capability | Public status | In Flipper One Demo | Notes |
| --- | --- | --- | --- |
| Rockchip RK3576 (4× A72 + 4× A53, Mali-G52, 6 TOPS NPU) | Official | Info | Shown in About/system readouts; telemetry is simulated. |
| RP2350B co-processor (display, buttons, touchpad, haptics, LEDs, power) | Official | Partial | Panel, boot, LED, haptics, PTT and power flows simulated. |
| 4/8/16 GB LPDDR5 and 64/128 GB UFS | Official | Info | Storage usage and disk screens are mock values. |
| microSD UHS-I | Documented, needs verification | Info | Mentioned in boot/disk surfaces. |
| 2.39″ 256×144 monochrome LCD, 64 grey levels, amber backlight | Official | Full | Canvas panel with 64-grey quantiser and backlight setting. |
| 5 soft keys, D-pad, Back, touchpad, Power, PTT | Official | Full | Device hotspots, touch-deck buttons and keyboard mapping. |
| USB-C1 USB 3.1 + DisplayPort Alt Mode + PD | Official | Partial | Desktop Mode monitor surface; PD/charging info only. |
| USB-C2, USB-A host ports | Official | Info | USB gadget apps are simulated. |
| HDMI 2.1 + CEC, 4K120 output | Official | Partial | TV Media Box surface and CEC remote are simulated at 640×360. |
| 2× Gigabit Ethernet (RTL8211F) | Official | Partial | Interface cards, cable tester, LED tools, sniffing log are simulated. |
| Wi-Fi 6E MT7921, 2×2 MIMO, BT 5.2 | Official; 6 GHz test failed on prototype | Partial | Scanner/AP/audit states are simulated; no radio use. |
| NAU8822 audio codec, 3.5 mm TRRS, mic/speaker | Official (speaker partly provisional) | Partial | Codec bring-up, Tone Lab, voice recorder, radio and PTT are simulated. |
| Nano-SIM + eSIM, 5G M.2 modem (RM520N-GL) | Official module; Flipper SIM service coming later | Partial | 5G Modem app with SIM/eSIM, antenna and radio toggles. |
| M.2 Key-B expansion (5G, GNSS, NVMe, AI, SDR) | Official | Partial | Expansion Bay app lists and simulates module flows. |
| 20-pin GPIO (USB 2.0, I²C, SPI, UART, CAN, PWM, I²S, ADC) | Official | Partial | Expansion Bay covers camera and walkie-talkie modules. |
| Debug port + RP2350 debug probe | Official | Info | Not a user-facing demo flow. |
| 24 Wh battery, USB PD input/output, power budget | Provisional | Partial | Battery, power and charging modals use mock readings. |
| Power bank / MCU-only mode | Official/demonstrated | Full | Interactive MCU power-bank mode in the boot/power tools. |
| LoRa (RP2350 + SX1262; Meshtastic, MeshCore, Reticulum) | Planned prototype | Partial | Expansion Bay module flow. |
| Optional wideband SDR (24–1700 MHz) | Planned, spec unfinalised | Partial | Expansion Bay SDR view; FPV/Radio Detector use built-in Wi-Fi SDR. |
| GNSS M.2 receiver (GPS/GLONASS/Galileo/BeiDou) | Supported category, no shipping module | Partial | Expansion Bay GNSS skyplot. |
| USB camera module, SA828 walkie-talkie module | Documented GPIO module designs, not in campaign | Partial | Expansion Bay camera viewfinder and PTT radio. |
| Satellite/NTN modem | Planned / partner sought | Planned | Not simulated. |
| Built-in NFC/RFID/sub-GHz/IR | Absent on Flipper One | — | Not included (those are Flipper Zero features). |

## 2. Handheld OS, boot and system tools

| Capability | Public status | In Flipper One Demo | Notes |
| --- | --- | --- | --- |
| Debian-based handheld OS with Btrfs profiles | Official | Full | Profile switching, per-profile app state and resettable state simulated. |
| Stock profiles: Desktop, TV Media Box, Router, No Graphics, Minimal | Official | Full | Plus a “Normal” basic OpenUI profile for the classic demo. |
| Boot menu with profile selection, default profile, storage source, kernel and video output options | Official/demonstrated | Full | Simulated boot-menu tools; no real bootloader. |
| Profile clone / rename / delete / default | Official | Full | Interactive profile manager in the boot-menu tools. |
| Btrfs read-only snapshots, stock snapshots, restore | Official | Full | Create, restore and delete simulated snapshots. |
| OS installer (USB RAM boot, verify SHA-256, install to UFS/microSD) | Official/demonstrated | Full | Simulated dry-run and write flow; no real disk writes. |
| Recovery OS (RAM boot, reinstall/restore) | Official/demonstrated | Full | Interactive simulated recovery screen in the boot tools. |
| Mainline + BSP kernel selection | Official | Full | Kernel option in the boot-menu tools. |
| Atomic updates / shareable user profiles | Planned | Planned | Not simulated. |
| OpenUI panel framework (original pixel UI) | Official | Full | Original pixel UI rendered on canvas with the licensed pixel fonts. |
| Browser remote control (`:8899`) | Official/demonstrated | Partial | The whole browser demo is the remote-like surface. |
| Power Meter (whole-system wattmeter) | Official/demonstrated | Full | Dedicated screen with 4 pages (overview, rails, chips, history/peak), 5 scenarios, charger and USB-PD readouts. |
| 5G Modem built-in app (ModemManager, antenna metrics, SIM/eSIM) | Official prototype | Full | App under Network/Apps. |
| Operation modes: off, MCU/power bank, boot menu, Linux | Official | Full | Off, MCU/power-bank, boot menu and Linux are interactive. |
| MCU A/B firmware slots and rollback | Official | Info | Described in build docs; not interactive. |
| Desktop Mode over USB-C DisplayPort | Official | Full | Dark/orange desktop with the official Flipper splash logo bottom right, full-width dock with logo launcher glyph, log terminal and teal system monitor open at boot; fullscreen via button/F, Esc exits. Includes a persistent virtual file manager (create, upload, rename, delete, drag-drop, notes open/save), browser, notes with export, settings, software manager with search/filter plus local AppImage/FlipCTL script install and removal, Network Lab (virtual Wi-Fi APs), MPV with speed/loop/seek, window snapping, app search, calendar popover, notification center, window overview and shortcut help. |

## 3. Network and security features

| Capability | Public status | In Flipper One Demo | Notes |
| --- | --- | --- | --- |
| Classic Wi-Fi router (ETH0 WAN, AP + ETH1 + USB LAN, DHCP, iperf3) | Official/demonstrated | Full | Router profile dashboard with 6 pages (overview, clients, VPN, firewall, QoS, DHCP leases); no live traffic. |
| Multi-WAN (up to 5 uplinks), failover, load balancing, firewall | Official target | Full | Router dashboard pages for multi-WAN, failover, clients, VPN, firewall, QoS priorities and DHCP lease reservations. |
| Concurrent STA+AP / dual-band | Demonstrated (single-channel; 6 GHz failed) | Info | Not a separate flow. |
| VPN gateway (WireGuard, IKEv2, OpenVPN, leak-proof mode) | Official design | Partial | VPN page, routing toggle and Quick Settings toggle; no real tunnel. |
| Ethernet transparent inline sniffer / PCAP / Wireshark mirror | Official design | Partial | Network Scanner passive log and USB Ethernet card. |
| Passive/active LAN discovery (ARP/ND, DHCP, VLAN, services) | Official design | Partial | Network Scanner host list, details, passive monitor. |
| USB Wi-Fi/Ethernet adapter with MAC proxying | Official design | Info | Described, not interactive. |
| Wi-Fi monitor mode / PMKID capture | Demonstrated on prototype | Not simulated | Simulation only; no live capture features. |
| Wi-Fi Scanner app | Official catalog | Full | Reads the APs defined in Desktop Mode → Network Lab; virtual signal drift, scrolling list, empty state when the lab is empty. No host Wi-Fi scan. |
| Wi-Fi Cam Detector / WLAN Security audit | Community demo concepts | Full | Derived from the same virtual lab APs (security, WPS and camera flags); no offensive functions, no host scan. |
| Network Scanner app | Campaign promise (not in public catalog) | Full | Simulated discovery + passive log; no real packets. |
| Ping, Speed Test, Browser apps | Official catalog | Full | Mock targets/servers/pages. |
| Tor node / multi-service demo | Demonstrated | Planned | Not simulated. |

## 4. SDR, FPV and media

| Capability | Public status | In Flipper One Demo | Notes |
| --- | --- | --- | --- |
| BirriaSDR receive-only MT7921 SDR | Official project + demonstrated | Partial | FPV Receiver and Radio Detector are simulated procedural SDR views. |
| FPV Receiver app, 5.8 GHz analog feed decode | Official catalog + demonstrated | Full | 48 channels, scan, tune, gain, fit, stream, auto-tune. |
| Radio Detector app | Official catalog | Full | Band survey with spectrum and carrier list. |
| Wideband SDR 24–1700 MHz add-on | Planned, spec unfinalised | Partial | Expansion Bay view only. |
| Internet radio, Video Player, Screen Recorder, Voice Recorder | Official catalog | Full | All media is procedurally generated; no audio/video files or real capture. |
| TV Media Box profile with Kodi + CEC | Official/demonstrated | Full | Original Kodi-style canvas UI, player, slideshow, visualizer, 9-row settings, sleep timer, subtitles, audio-track selector and per-video resume progress. |
| Hardware video decode (H.264) | Official/demonstrated | Partial | Video Player simulates playback and hardware path. |

## 5. Published app catalog (29 apps)

All 29 entries from the public `flipctl-apps` catalog (`apps.toml`) are present
as interactive simulations. “Runtime” reflects the real catalog label; the
browser demo runs TypeScript/Canvas simulations, not those runtimes.

| # | App | Catalog category | Real runtime | Demo status |
| --- | --- | --- | --- | --- |
| 1 | Breathing LED | Test Tools | Python | Full |
| 2 | Browser | Network | Rust/WebKit | Full |
| 3 | Disk Benchmark | Test Tools | Rust | Full |
| 4 | Dither Test | Test Tools | Rust | Full |
| 5 | Doom | Games | Rust/SDL | Full (original raycaster scene) |
| 6 | ETH LED | Test Tools | Python | Full |
| 7 | Ethernet Tester | Test Tools | Python | Full |
| 8 | FPV Receiver | SDR | Rust | Full |
| 9 | Hello World | — | Rust | Full |
| 10 | Internet radio | Media | Rust | Full |
| 11 | JavaScript Runtime | Runtimes | QuickJS | Full |
| 12 | NAU8822 Bring-up | Test Tools | Python | Full |
| 13 | Network LEDs | Test Tools | Python | Full |
| 14 | Ping | Network | Python | Full |
| 15 | Python Runtime | Runtimes | Python | Full |
| 16 | Radio Detector | SDR | Rust | Full |
| 17 | Screen Recorder | Media | Rust | Full |
| 18 | Speed test | Network | Rust | Full |
| 19 | System Monitor | System | Rust | Full |
| 20 | Thermals | System | Python | Full |
| 21 | Tone Lab | Test Tools | Rust | Full |
| 22 | Uptime | System | JavaScript | Full |
| 23 | USB Analyzer | USB | Python | Full |
| 24 | USB Audio Bridge | USB | Rust | Full |
| 25 | USB BT Keyboard Touchpad | USB | Rust | Full |
| 26 | USB Device Bridge | USB | Rust | Full |
| 27 | Video Player | Media | Rust/MPV | Full |
| 28 | Voice recorder | Media | Rust | Full |
| 29 | Wi-Fi Scanner | Network | Rust | Full |

### Built-in and expansion apps (6)

| App | Kind | Demo status | Notes |
| --- | --- | --- | --- |
| Wi-Fi Cam Detector | Original lab | Full | Passive radar scan for simulated Wi-Fi cameras. |
| WLAN Security | Original lab | Full | Audit list with findings and advice; defensive only. |
| Network Scanner | Original lab | Full | Host discovery, host detail, passive monitor log. |
| TV Media Box | Built-in profile app | Full | HDMI/CEC TV surface and remote. |
| 5G Modem | Built-in app | Full | Signal, antenna, data, SIM/eSIM views. |
| Expansion Bay | Original lab | Full | M.2/GPIO modules: 5G, LoRa, GNSS, SDR, camera, walkie-talkie, NVMe, NPU, Power Bank. |

**Total: 86 interactive apps** — 35 built-in apps (29 catalog + 6
built-in/expansion), 50 new shipped `/apps` apps and the `example-counter`
example. Every app under [`apps/`](../apps/README.md) is a normal custom app
(one folder per app with `app.ts`, discovered automatically at build time).

## 6. Expansion modules (Expansion Bay)

| Module | Public status | Demo status | Notes |
| --- | --- | --- | --- |
| Quectel RM520N-GL 5G modem | Official optional module | Partial | Also covered by 5G Modem app. |
| LoRa SX1262 (Meshtastic / MeshCore / Reticulum) | Planned prototype | Partial | Simulated protocol and message flow. |
| GNSS receiver | Supported M.2 category | Partial | Simulated skyplot and fix. |
| Optional wideband SDR | Planned | Partial | Simulated tuner/spectrum. |
| USB camera (GPIO module) | Documented design | Partial | Pixel-art viewfinder and snapshot counter. |
| SA828 walkie-talkie (GPIO module) | Documented design | Partial | Simulated VHF channel and PTT TX from the device PTT key. |
| NVMe SSD / AI accelerator | Supported M.2 categories | Partial | Simulated capacity and NPU readouts. |
| Power Bank module | Official/demonstrated | Partial | Simulated power-bank flow in Expansion Bay. |
| Satellite/NTN | Planned/partner sought | Planned | Not simulated. |

## 7. New features in this release (25)

| # | Feature | Where | What it does |
| --- | --- | --- | --- |
| 1 | Window snapping | Desktop Mode | Alt+Left/Right snap the active window to a half, Alt+Up maximizes, Alt+Down restores. |
| 2 | Desktop search launcher | Desktop Mode | Ctrl+Space or the dock launcher opens a searchable app launcher. |
| 3 | Clock and calendar popover | Desktop Mode | Full date, ISO week, uptime and Night Light quick toggle. |
| 4 | Notification center | Desktop Mode | Unread badge, timestamped history of desktop actions and Clear all. |
| 5 | Window overview | Desktop Mode | Focus/Open, Minimize and Close for every window plus Show desktop. |
| 6 | Expanded terminal commands | Desktop Mode | `date`, `uptime`, `whoami`, `pwd`, `ls`, `cat`, `mkdir`, `touch`, `rm`, `free -h`, `df -h`, `ip a`, `history`, `theme`, `wifi scan` (virtual lab), `open <app>`. |
| 7 | Software search and category filters | Desktop Mode | Live search, category chips with counts and empty state across all 86 apps, plus local AppImage/FlipCTL script install and removal. |
| 8 | MPV controls | Desktop Mode | Playback speed 0.5x–2x, loop toggle and clickable seek bar. |
| 9 | Notes enhancements | Desktop Mode | Live word/character/line counts and `.txt` export. |
| 10 | Keyboard shortcuts help | Desktop Mode | `?` or top-bar button opens the shortcut list. |
| 11 | Quick Settings screen | Handheld OpenUI | New Home row with 13 controls: Wi-Fi, mobile data, IPv6, NAT, hotspot, VPN, firewall, DND, battery saver, sound, haptics, backlight, notifications. |
| 12 | Do Not Disturb | Handheld OpenUI | Hides transient toasts from engine, built-in and custom apps, keeps history and shows a DND status badge. |
| 13 | Battery Saver | Handheld OpenUI | Caps backlight at 30%, restores the previous level when off and shows a SAVER badge. |
| 14 | Hotspot toggle | Handheld OpenUI | Quick Settings and Routing row with simulated AP name and client count. |
| 15 | VPN toggle | Handheld OpenUI | Quick Settings, Routing and Router dashboard share one simulated WireGuard state. |
| 16 | Firewall toggle | Handheld OpenUI | Quick Settings, Routing and Router dashboard share one simulated default-drop policy. |
| 17 | Apps category filter | Handheld OpenUI | VIEW cycles All, Network, Media, System, Tools, Games, Custom Apps (all 51 `/apps` apps) and Local Apps (installed from `~/Apps`). |
| 18 | Notification history | Handheld OpenUI | Quick Settings → Notifications lists recent toasts with timestamps, even when DND hid them. |
| 19 | Sleep timer | TV Media Box | Off/1/5/15/30 min with countdown badge and automatic stop. |
| 20 | Subtitles | TV Media Box | Off/English/German with timed mock captions in the player. |
| 21 | Audio track selector | TV Media Box | English 5.1, English Stereo or German 5.1 with a player badge. |
| 22 | Resume progress | TV Media Box | Per-video saved position, progress bars on cards and a resume toast. |
| 23 | QoS page | Router dashboard | Per-client priority (High/Normal/Low) with simulated limit summary. |
| 24 | DHCP leases page | Router dashboard | Lease list with Static/Dynamic reservation toggle. |
| 25 | Power Meter History & Peak page | Power Meter | Live rolling graph from recorded samples, 60 s average and peak hold. |

## 8. Shipped `/apps` apps (50 new)

All 50 are simulation-only custom apps under [`apps/`](../apps/README.md) using
the custom-app SDK and existing built-in icons. Together with the 35 built-in
apps and `example-counter` the demo lists **86 working apps**. The handheld
**Custom Apps** filter lists all 51 `/apps` apps.

| Category | Apps |
| --- | --- |
| Productivity & time (12) | Pomodoro Timer, Unit Converter, Tip Calculator, Stopwatch, Countdown Timer, World Clock, Habit Tracker, Water Tracker, Grocery List, Budget Planner, Packing List, Expense Log |
| Utilities & reference (13) | Random Picker, Dice Roller, Coin Flipper, Password Forge, QR Sketch, Palette Lab, Binary Clock, Hex Viewer, Resistor Code, Subnet Calculator, Logic Gates, Periodic Table, Planet Guide |
| Science, outdoors & health (9) | Star Map, Moon Phase, Tide Table, Weather Station, Compass Rose, Pedometer, Pulse Coach, Sleep Log, Caffeine Log |
| Kitchen, home & hobbies (8) | Recipe Cards, Brew Timer, Tea Steep, Plant Care, Aquarium Monitor, Guitar Tuner, Chord Library, Drum Sequencer |
| Creative & games (8) | Metronome, Morse Trainer, Pixel Paint, ASCII Banner, Memory Grid, Tic-Tac-Toe, Lights Out, Pixel Snake |

## 9. Deliberately not implemented

- Real network, Wi-Fi, Bluetooth, SDR, USB, serial or audio-device access.
- Real captures, packet injection, deauthentication, credential collection,
  brute force, exploit generation or any offensive capability.
- Firmware flashing, real bootloader/kexec, real UEFI/OS installation.
- Firmware code, official documentation prose, Figma/UI artwork or marketing
  photos. Official artwork is limited to the MIT-licensed Flipper One device
  render and the documented desktop wallpaper mark (see [LEGAL.md](LEGAL.md)
  and [ASSET_SOURCES.md](../ASSET_SOURCES.md)).
- Real execution of uploaded AppImages or FlipCTL scripts: files are validated,
  stored in the virtual `~/Apps` and listed on the handheld, but never run.
- Host Wi-Fi scanning: Network Lab APs are the only networks the demo sees.
- Any account system, backend, database, analytics or outbound network calls.

## 10. Local files, local apps and virtual Wi-Fi lab

These extend the existing Desktop Mode and handheld apps without any backend
or real hardware access. Both stores live in browser `localStorage` and can be
reset from their UI (Network Lab Reset/Clear; delete files in Files).

| Feature | Where | What it does |
| --- | --- | --- |
| Persistent virtual file system | Desktop → Files | Create file/folder, upload, rename, delete with confirmation, drag-drop upload, preview; text files open in Notes and Save writes back. Terminal `ls`, `cat`, `mkdir`, `touch`, `rm` share the same store. |
| Local app install | Desktop → Software | Upload or drop `.AppImage` (ELF + `AI\x01`/`AI\x02` magic) or `.fap.py/.fap.js/.fap.lua/.fap.sh` with a `# /// flipctl` manifest block. Shows size, SHA-256 and source path; invalid files are rejected with a message. |
| Local app management | Desktop → Software → Local Apps | Lists installed local apps, shows details and removes them by deleting the file from `~/Apps`. |
| Handheld local apps | Handheld → Apps → Local Apps | Local app appears in the app list, has an info page (type, file, size, SHA-256), app-switcher card and works with app kill. A note states that ARM64 execution belongs to the real device. |
| Virtual Wi-Fi lab | Desktop → Network Lab | Add, edit, delete, clear or reset virtual access points (SSID, security, band, channel, base signal, WPS, camera-like flag). Persisted in the browser. |
| Lab-driven handheld scans | Wi-Fi Scanner, WLAN Security, Wi-Fi Cam Detector | Read only the lab APs with virtual signal drift, scrolling lists, empty states and dynamic scan toasts. The Wi-Fi settings row shows the live AP count; `wifi scan` in Terminal reads the same lab. |
