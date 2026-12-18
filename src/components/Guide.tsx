import type { ReactElement } from "react";
import { APPS } from "../flipper/data";
import "../guide.css";

const TICKER_ITEMS = [
  "256 × 144 LCD",
  "64 GREYS",
  "AMBER BACKLIGHT",
  "14 HOTSPOTS",
  `${APPS.length} APPS`,
  "6 OS PROFILES",
];

export function Ticker(): ReactElement {
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker__inner">
        {TICKER_ITEMS.map((item) => (
          <span className="ticker__item" key={item}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Guide(): ReactElement {
  return (
    <section className="guide" id="controls" aria-labelledby="controls-title">
      <header className="guide__head">
        <p className="guide__kicker">
          <span className="guide__mark" aria-hidden="true" />
          CONTROLS / REFERENCE
        </p>
        <h2 className="guide__title" id="controls-title">
          Two ways to <em>drive</em> it.
        </h2>
      </header>

      <div className="guide__grid">
        <article className="guide__col">
          <span className="guide__num">01</span>
          <h3>On the device</h3>
          <p className="guide__intro">
            Every control on the render is live. Hover to reveal the hotspots, then
            click or tap to press.
          </p>
          <ul className="list">
            <li>
              <strong>D-pad &amp; OK</strong>
              <span>Move through menus and open apps.</span>
            </li>
            <li>
              <strong>Soft keys</strong>
              <span>ESC, VIEW, POWER, EDIT and RUN sit under the screen.</span>
            </li>
            <li>
              <strong>Touchpad</strong>
              <span>Swipe in any direction to navigate. Tap to press OK.</span>
            </li>
            <li>
              <strong>PTT</strong>
              <span>Hold to transmit. The status bar shows PTT TX while active.</span>
            </li>
            <li>
              <strong>Power</strong>
              <span>
                Tap for the power menu. Hold for one second to switch off — hold
                again to open the boot menu.
              </span>
            </li>
          </ul>
        </article>

        <article className="guide__col">
          <span className="guide__num">02</span>
          <h3>On your keyboard</h3>
          <p className="guide__intro">The same inputs, no mouse needed.</p>
          <dl className="keys">
            <div>
              <dt>
                <kbd>↑</kbd>
                <kbd>↓</kbd>
                <kbd>←</kbd>
                <kbd>→</kbd>
              </dt>
              <dd>D-pad</dd>
            </div>
            <div>
              <dt>
                <kbd>Enter</kbd>
              </dt>
              <dd>OK</dd>
            </div>
            <div>
              <dt>
                <kbd>Backspace</kbd>
                <span className="keys__slash">/</span>
                <kbd>Esc</kbd>
              </dt>
              <dd>Back / ESC</dd>
            </div>
            <div>
              <dt>
                <kbd>Z</kbd>
                <kbd>X</kbd>
                <kbd>C</kbd>
                <kbd>V</kbd>
                <kbd>B</kbd>
              </dt>
              <dd>Soft keys, left to right</dd>
            </div>
            <div>
              <dt>
                <kbd>Tab</kbd>
              </dt>
              <dd>App switcher</dd>
            </div>
            <div>
              <dt>
                <kbd>A</kbd>
                <span className="keys__hint">hold</span>
              </dt>
              <dd>Push to talk</dd>
            </div>
            <div>
              <dt>
                <kbd>P</kbd>
                <span className="keys__hint">hold 1 s</span>
              </dt>
              <dd>Power / hold: boot menu</dd>
            </div>
          </dl>
        </article>

        <article className="guide__col guide__col--try">
          <span className="guide__num">03</span>
          <h3>Worth a look</h3>
          <p className="guide__intro">
            {APPS.length} working app demos and six OS profiles, all simulated.
          </p>
          <ol className="tries">
            <li>
              <span className="tries__num">01</span>
              <div>
                <strong>Boot menu / OS profiles</strong>
                <p>
                  Pick Normal, Desktop Mode, TV Media Box, Router, No Graphics or
                  Minimal System with ↑ / ↓, then OK or RUN to boot. Clone, rename,
                  delete or set a default profile, and create or restore snapshots.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">02</span>
              <div>
                <strong>TV Media Box</strong>
                <p>
                  Boots straight into the TV on HDMI. D-pad steers, BACK goes back,
                  VIEW is play/pause, EDIT is stop; the on-page remote works too.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">03</span>
              <div>
                <strong>Desktop Mode</strong>
                <p>
                  Opens a monitor over USB-C DP Alt. Drag windows, use the dock:
                  Files, Terminal, Browser, MPV, Software manager, Network Lab,
                  System Monitor, Notes and Settings. Create, upload and delete
                  files in Files, add or remove AppImages and FlipCTL scripts in
                  Software, and define the virtual access points in Network Lab.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">04</span>
              <div>
                <strong>FPV Receiver</strong>
                <p>
                  RUN scans 48 channels and finds 4 carriers. ↑ / ↓ picks one,
                  ← / → tunes, VIEW channels, EDIT setup, OK info.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">05</span>
              <div>
                <strong>Wi-Fi Cam Detector</strong>
                <p>
                  VIEW or RUN starts the passive radar scan. OK opens camera
                  details for each signal; network and camera flags come from
                  Desktop Mode → Network Lab.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">06</span>
              <div>
                <strong>WLAN Security audit</strong>
                <p>
                  VIEW or RUN audits nearby networks for WPA3, WPS and rogue APs.
                  OK shows findings, advice and score.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">07</span>
              <div>
                <strong>Network Scanner</strong>
                <p>
                  VIEW or RUN discovers hosts and open ports. OK shows details,
                  VIEW returns; RUN switches to the passive log.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">08</span>
              <div>
                <strong>Classic + app switcher</strong>
                <p>
                  Hello, System Monitor, Wi-Fi, Radio, Speedtest, Ping, 5G Modem and
                  Uptime live under Apps. Tab opens the app switcher; EDIT kills.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">09</span>
              <div>
                <strong>Power Meter &amp; Router</strong>
                <p>
                  Tap POWER for the power menu and open Power Meter (four pages,
                  five load scenarios, history/peak hold, USB-PD). Boot the Router
                  profile for a multi-WAN dashboard with failover, clients, VPN,
                  firewall, QoS and DHCP leases.
                </p>
              </div>
            </li>
            <li>
              <span className="tries__num">10</span>
              <div>
                <strong>Catalog apps &amp; Expansion Bay</strong>
                <p>
                  Doom, Python and JavaScript runtimes, USB analyzer/audio/keyboard/
                  device bridge, Tone Lab, Disk Benchmark, Dither Test, LED tools and
                  the Expansion Bay modules (5G, LoRa, GNSS, SDR, camera, radio,
                  NVMe, NPU, power bank) are all in Apps.
                </p>
              </div>
            </li>
          </ol>
        </article>
      </div>
    </section>
  );
}

export function SiteFooter(): ReactElement {
  return (
    <footer className="site-footer" id="legal">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <span className="site-footer__mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" focusable="false" aria-hidden="true">
                <path d="M9 5h15v5h-9v4h8v5h-8v8H9z" fill="currentColor" />
              </svg>
            </span>
            <div>
              <p className="site-footer__word">
                FLIPPER ONE <span>DEMO</span>
              </p>
              <p className="site-footer__tag">
                Independent interaction study. Whole device, one browser tab.
              </p>
            </div>
          </div>

          <nav className="site-footer__links" aria-label="Credits and links">
            <a href="/licenses/Inter.txt">Inter — SIL OFL</a>
            <a href="/licenses/HaxrCorp4090-FlipCTL.txt">
              OpenMono (HaxrCorp 4090) — CC BY-SA 3.0
            </a>
            <a href="/licenses/Busy9px-FlipCTL.txt">Busy9px — MIT</a>
            <a href="/licenses/Born2bSportyV2-FlipCTL.txt">
              Born2bSportyV2 — Unlicense
            </a>
            <a href="/licenses/flipctl-apps-MIT.txt">App icons — MIT</a>
            <a href="/licenses/flipctl-slint-MIT.txt">UI icons — MIT</a>
            <a href="/LICENSE">Project — MIT</a>
            <a href="/NOTICE">NOTICE</a>
          </nav>
        </div>

        <p className="site-footer__note">
          Independent, unofficial fan-made interaction study. Not affiliated with,
          endorsed by, or sponsored by Flipper Devices Inc. Flipper One and Flipper
          are trademarks of Flipper Devices Inc., used only for factual reference.
          Simulation only — no real radio, network or hardware access.
        </p>
      </div>
    </footer>
  );
}
