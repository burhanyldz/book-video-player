/**
 * Custom Book Video Player - Enhanced Plyr Implementation
 * Configurable video player with interactive features for educational content
 */

class BookVideoPlayer {
  constructor(config = {}) {
    // Default configuration
    this.config = {
      // Core features toggles
      features: {
        showSubject: false,
        showSubTopic: false,
        enableApplications: false,
        showTopicListButton: false,
        enableKeyboardControls: true,
        enableFastForward: true,
        enableCaptionSettings: true,
        ...config.features
      },
      
      // Content settings
      content: {
        subject: "Konu Başlığı",
        subTopic: "Konu Açıklaması",
        applications: [],
        ...config.content
      },
      
      // Player settings
      player: {
        pauseOnApplication: true,
        autoHideControls: true,
        skipSeconds: 10,
        controlsTimeout: 3000,
        ...config.player
      },
      
      // UI settings
      ui: {
        mobileBreakpoint: 500,
        ...config.ui
      },
      
      // Callbacks
      callbacks: {
        onTopicListClick: null,
        onApplicationTrigger: null,
        onPlayerReady: null,
        ...config.callbacks
      }
    };

    // Initialize state
    this.state = {
      initialized: false,
      firstPlay: false,
      currentTime: 0,
      areControlsVisible: true,
      hideControls: false
    };

    // Initialize timeouts
    this.timeouts = {
      controlTimeout: null,
      placeholderCaptionTimeout: null
    };

    // Initialize DOM elements
    this.elements = {
      container: null,
      topMenuContainer: null,
      fastForwardArea: null,
      fastRewindArea: null
    };

    // Initialize player instance
    this.player = null;

    // Initialize caption settings
    this.captionSettings = new CaptionSettings();

    // Load saved settings
    this.loadLocalStorageSettings();
  }

  /**
   * Initialize the player with configuration
   */
  async init() {
    try {
      this.player = await this.initPlayer();
      
      // Setup keyboard controls if enabled
      if (this.config.features.enableKeyboardControls) {
        this.setupKeyboardControls();
      }
      
      if (this.config.callbacks.onPlayerReady) {
        this.config.callbacks.onPlayerReady(this.player);
      }
      return this.player;
    } catch (error) {
      console.error('Failed to initialize player:', error);
      throw error;
    }
  }

  /**
   * Initialize the Plyr player
   */
  async initPlayer() {
    return new Promise((resolve, reject) => {
      const applications = this.config.content.applications;
      const pauseOnApplication = this.config.player.pauseOnApplication;

      // Create markers from applications
      const points = applications.map(app => app.marker);

      // Determine if controls should be hidden based on device type
      this.state.hideControls = this.isMouseConnected() && this.config.player.autoHideControls;

      const playerElement = document.getElementById("player");
      if (!playerElement) {
        reject(new Error("Player element not found"));
        return;
      }

      this.player = new Plyr(playerElement, this.getPlayerConfig(points));

      this.player.on("ready", (event) => {
        setTimeout(() => {
          resolve(this.player);
        }, 1000);

        if (!this.state.initialized) {
          this.state.initialized = true;
          this.setupPlayerUI(event.detail.plyr);
          this.bindPlayerEvents();
          
          // Initialize overlay play button state
          this.initializeOverlayPlayButton();
        }
      });

      // Setup application time tracking
      if (this.config.features.enableApplications && pauseOnApplication && applications.length > 0) {
        this.setupApplicationTracking(applications);
      }
    });
  }

  /**
   * Get Plyr configuration
   */
  getPlayerConfig(points) {
    return {
      clickToPlay: false,
      invertTime: false,
      playsinline: true,
      hideControls: this.state.hideControls,
      controls: [
        'play-large', 'play', 'progress', 'current-time', 'duration', 
        'mute', 'volume', 'captions', 'settings', 'pip', 'airplay', 'fullscreen'
      ],
      i18n: {
        restart: "Tekrar başlat",
        rewind: "{seektime}s geri",
        play: "Oynat",
        pause: "Duraklat",
        fastForward: "{seektime}s İleri",
        seek: "Git",
        seekLabel: "{currentTime}/{duration}",
        played: "Oynatılan",
        buffered: "Önbellek",
        currentTime: "Şimdiki zaman",
        duration: "Süre",
        volume: "Ses",
        mute: "Sessiz",
        unmute: "Ses aç",
        enableCaptions: "Altyazıları aç",
        disableCaptions: "Altyazıları kapat",
        download: "İndir",
        enterFullscreen: "Tam ekran",
        exitFullscreen: "Tam ekranı kapat",
        frameTitle: "Player for {title}",
        captions: "Altyazılar",
        settings: "Ayarlar",
        pip: "Resim içinde resim",
        menuBack: "Önceki menüye dön",
        speed: "Hız",
        normal: "Normal",
        quality: "Kalite",
        loop: "Döngü",
        start: "Başlangıç",
        end: "Son",
        all: "Tümü",
        reset: "Sıfırla",
        disabled: "Kapalı",
        enabled: "Açık",
      },
      markers: { enabled: this.config.features.enableApplications, points: points }
    };
  }

  /**
   * Setup player UI elements
   */
  setupPlayerUI(player) {
    this.elements.container = document.querySelector(".plyr");

    // Add subject and subtopic if enabled
    if (this.config.features.showSubject || this.config.features.showSubTopic) {
      this.createContentHeaders();
    }

    // Setup responsive layout
    this.setupResponsiveLayout();

    // Setup topic list button if enabled
    if (this.config.features.showTopicListButton) {
      this.setupTopicListButton();
    }

    // Setup caption settings if enabled
    if (this.config.features.enableCaptionSettings && this.player.currentTrack !== -1) {
      this.setupCaptionSettings();
    }
  }

  /**
   * Create content headers (subject and subtopic)
   */
  createContentHeaders() {
    if (this.config.features.showSubject) {
      const subjectDiv = this.createElement("div", "player_subject", 
        `<span>${this.config.content.subject}</span>`);
      this.elements.container.appendChild(subjectDiv);
    }

    if (this.config.features.showSubTopic) {
      const subTopicDiv = this.createElement("div", "player_sub_topic", 
        `<span>${this.config.content.subTopic}</span>`);
      this.elements.container.appendChild(subTopicDiv);
    }
  }

  /**
   * Setup responsive layout based on screen size
   */
  setupResponsiveLayout() {
    const width = document.getElementById("player").offsetWidth;
    const isMobile = width < this.config.ui.mobileBreakpoint;

    if (isMobile) {
      this.setupMobileLayout();
    } else {
      this.setupDesktopLayout();
    }
  }

  /**
   * Setup mobile layout
   */
  setupMobileLayout() {
    // Hide elements that don't fit on mobile
    this.hideElement('input[data-plyr="volume"]');
    this.hideElement(".plyr__time--duration");
    this.hideElement('button[data-plyr="captions"]');

    // Move buttons to floating positions
    this.addClassToElement('button[data-plyr="fullscreen"]', "floating-button-0");
    this.addClassToElement(".plyr__menu", "floating-button-1");
    this.addClassToElement('button[data-plyr="pip"]', "floating-button-2");

    // Create top menu container
    this.elements.topMenuContainer = this.createElement("div", "top-menu-container");
    
    // Move buttons to top menu
    this.moveElementsToTopMenu([
      'button[data-plyr="fullscreen"]',
      ".plyr__menu",
      'button[data-plyr="pip"]'
    ]);

    // Add top menu container to player if it doesn't contain it
    if (!this.elements.container.contains(this.elements.topMenuContainer)) {
      this.elements.container.appendChild(this.elements.topMenuContainer);
    }

    // Add top-menu class to make settings menu appear at top
    this.addClassToElement(".plyr__menu__container", "top-menu");
  }

  /**
   * Setup desktop layout
   */
  setupDesktopLayout() {
    // Topic list button will be added inline with other controls
  }

  /**
   * Setup topic list button
   */
  setupTopicListButton() {
    const topicListButton = this.createElement("div", null, this.getTopicListButtonHTML());
    topicListButton.addEventListener("click", () => {
      if (this.config.callbacks.onTopicListClick) {
        this.player.pause();
        this.config.callbacks.onTopicListClick();
      }
    });

    const width = document.getElementById("player").offsetWidth;
    const isMobile = width < this.config.ui.mobileBreakpoint;

    if (isMobile) {
      // Ensure top menu container exists
      if (!this.elements.topMenuContainer) {
        this.elements.topMenuContainer = this.createElement("div", "top-menu-container");
      }
      
      topicListButton.classList.add("topic-list-button");
      this.elements.topMenuContainer.appendChild(topicListButton);
      
      // Add top menu container to player if it doesn't contain it
      if (!this.elements.container.contains(this.elements.topMenuContainer)) {
        this.elements.container.appendChild(this.elements.topMenuContainer);
      }
    } else {
      // Add to desktop controls
      const captionButton = document.querySelector('button[data-plyr="captions"]');
      if (captionButton) {
        topicListButton.classList.add("plyr__controls__item");
        captionButton.parentNode.insertBefore(topicListButton, captionButton);
      }
    }
  }

  /**
   * Get topic list button HTML
   */
  getTopicListButtonHTML() {
    return `<button class="plyr__controls__item plyr__control" type="button" aria-pressed="false">
      <svg height="24px" viewBox="0 -960 960 960" width="24px" fill="#e8eaed">
        <path d="M320-280q17 0 28.5-11.5T360-320q0-17-11.5-28.5T320-360q-17 0-28.5 11.5T280-320q0 17 11.5 28.5T320-280Zm0-160q17 0 28.5-11.5T360-480q0-17-11.5-28.5T320-520q-17 0-28.5 11.5T280-480q0 17 11.5 28.5T320-440Zm0-160q17 0 28.5-11.5T360-640q0-17-11.5-28.5T320-680q-17 0-28.5 11.5T280-640q0 17 11.5 28.5T320-600Zm120 320h240v-80H440v80Zm0-160h240v-80H440v80Zm0-160h240v-80H440v80ZM200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v560q0 33-23.5 56.5T760-120H200Zm0-80h560v-560H200v560Zm0-560v560-560Z"/>
      </svg>
      <span class="plyr__sr-only">Konu listesi</span>
    </button>`;
  }

  /**
   * Bind player events
   */
  bindPlayerEvents() {
    this.player.on("play", (event) => this.handlePlay(event));
    this.player.on("pause", (event) => this.handlePause(event));
    this.player.on("ended", (event) => this.handleEnded(event));
    this.player.on("controlshidden", (event) => this.handleControlsHidden(event));
    this.player.on("controlsshown", (event) => this.handleControlsShown(event));
    this.player.on("enterfullscreen", (event) => this.handleEnterFullscreen(event));
    this.player.on("exitfullscreen", (event) => this.handleExitFullscreen(event));
    
    // Also listen to the native video element events as backup
    const videoElement = this.player.media;
    if (videoElement) {
      videoElement.addEventListener('play', () => {
        console.log('Native play event fired');
        this.hideOverlayPlayButton();
      });
      videoElement.addEventListener('pause', () => {
        console.log('Native pause event fired');
        this.showOverlayPlayButton();
      });
      videoElement.addEventListener('ended', () => {
        console.log('Native ended event fired');
        this.showOverlayPlayButton();
      });
    }
    
    if (this.config.features.enableCaptionSettings) {
      this.player.on("languagechange", (event) => this.handleLanguageChange(event));
      this.player.on("captionsenabled", (event) => this.handleCaptionsEnabled(event));
      this.player.on("captionsdisabled", (event) => this.handleCaptionsDisabled(event));
    }
  }

  /**
   * Handle play event
   */
  handlePlay(event) {
    if (!this.state.firstPlay) {
      this.state.firstPlay = true;
      this.hideContentHeaders();
      
      if (this.config.features.enableFastForward) {
        this.createFastControlAreas();
      }
    }

    // Hide the overlay play button when playing (with small delay to ensure DOM is ready)
    setTimeout(() => {
      this.hideOverlayPlayButton();
    }, 100);

    if (!this.state.hideControls) {
      this.hideControlsWithDelay();
    }
  }

  /**
   * Handle pause event
   */
  handlePause(event) {
    // Show the overlay play button when paused
    this.showOverlayPlayButton();

    if (!this.state.hideControls) {
      this.showControls();
    }
  }

  /**
   * Handle ended event
   */
  handleEnded(event) {
    // Show the overlay play button when video ends
    this.showOverlayPlayButton();
  }

  /**
   * Hide content headers when video starts playing
   */
  hideContentHeaders() {
    const subjectDiv = document.querySelector(".player_subject");
    const subTopicDiv = document.querySelector(".player_sub_topic");
    
    if (subjectDiv) subjectDiv.style.display = "none";
    if (subTopicDiv) subTopicDiv.style.display = "none";
  }

  /**
   * Create fast forward/rewind areas
   */
  createFastControlAreas() {
    // Fast forward area
    this.elements.fastForwardArea = this.createElement("div", "fast-forward-area", this.getFastForwardHTML());
    this.elements.fastForwardArea.addEventListener("click", () => this.fastForward());
    this.elements.container.appendChild(this.elements.fastForwardArea);

    // Fast rewind area
    this.elements.fastRewindArea = this.createElement("div", "fast-rewind-area", this.getFastRewindHTML());
    this.elements.fastRewindArea.addEventListener("click", () => this.fastRewind());
    this.elements.container.appendChild(this.elements.fastRewindArea);
  }

  /**
   * Setup application time tracking
   */
  setupApplicationTracking(applications) {
    // Only setup if applications are enabled
    if (!this.config.features.enableApplications) {
      return;
    }

    this.player.on("timeupdate", (event) => {
      this.state.currentTime = parseInt(event.detail.plyr.currentTime);
      
      applications.forEach((application) => {
        if (!application.stoppedBefore && application.pauseOnTime) {
          if (this.state.currentTime === application.marker.time) {
            application.stoppedBefore = true;
            this.player.pause();
            
            if (this.config.callbacks.onApplicationTrigger) {
              this.config.callbacks.onApplicationTrigger(application.marker);
            } else {
              application.actionFx(application.marker);
            }
          }
        }
      });
    });
  }

  /**
   * Handle controls hidden event
   */
  handleControlsHidden(event) {
    this.state.areControlsVisible = false;
    this.toggleElementVisibility(this.elements.topMenuContainer, false);
    this.toggleElementVisibility(this.elements.fastForwardArea, false);
    this.toggleElementVisibility(this.elements.fastRewindArea, false);
  }

  /**
   * Handle controls shown event
   */
  handleControlsShown(event) {
    this.state.areControlsVisible = true;
    this.toggleElementVisibility(this.elements.topMenuContainer, true);
    this.toggleElementVisibility(this.elements.fastForwardArea, true);
    this.toggleElementVisibility(this.elements.fastRewindArea, true);
  }

  /**
   * Handle enter fullscreen event
   */
  handleEnterFullscreen(event) {
    if (this.config.features.enableCaptionSettings && this.player.currentTrack !== -1) {
      const fullscreenSize = this.captionSettings.getSizes(true)
        .find(size => size.percentage === this.captionSettings.currentSize.percentage);
      this.captionSettings.setSize(fullscreenSize);
    }
  }

  /**
   * Handle exit fullscreen event
   */
  handleExitFullscreen(event) {
    if (this.config.features.enableCaptionSettings && this.player.currentTrack !== -1) {
      const normalSize = this.captionSettings.getSizes(false)
        .find(size => size.percentage === this.captionSettings.currentSize.percentage);
      this.captionSettings.setSize(normalSize);
    }
  }

  /**
   * Handle language change event
   */
  handleLanguageChange(event) {
    if (this.config.features.enableCaptionSettings) {
      setTimeout(() => this.setupCaptionSettings(), 100);
    }
  }

  /**
   * Handle captions enabled event
   */
  handleCaptionsEnabled(event) {
    if (this.config.features.enableCaptionSettings) {
      setTimeout(() => this.setupCaptionSettings(), 100);
    }
  }

  /**
   * Handle captions disabled event
   */
  handleCaptionsDisabled(event) {
    if (this.config.features.enableCaptionSettings) {
      setTimeout(() => this.removeCaptionSettings(), 100);
    }
  }

  /**
   * Setup caption settings menu
   */
  setupCaptionSettings() {
    // Implementation can be added based on the original code if needed
    // For now, using the caption settings class
    if (this.captionSettings) {
      this.captionSettings.setupMenu();
    }
  }

  /**
   * Remove caption settings menu
   */
  removeCaptionSettings() {
    const playerMenu = document.querySelector(".plyr__menu__container");
    if (!playerMenu) return;

    const menuId = playerMenu.getAttribute("id");
    const captionSettingsButton = document.getElementById(menuId + "-caption-settings-button");
    if (captionSettingsButton) {
      captionSettingsButton.remove();
    }
  }

  /**
   * Fast forward video
   */
  fastForward() {
    this.player.currentTime += this.config.player.skipSeconds;
    this.hideControlsWithDelay();
  }

  /**
   * Fast rewind video
   */
  fastRewind() {
    this.player.currentTime -= this.config.player.skipSeconds;
    this.hideControlsWithDelay();
  }

  /**
   * Hide controls with delay
   */
  hideControlsWithDelay() {
    if (this.player && this.player.playing) {
      clearTimeout(this.timeouts.controlTimeout);
      this.timeouts.controlTimeout = setTimeout(() => {
        const isMenuOpen = this.player.elements.container.classList.contains("plyr--menu-open");
        if (isMenuOpen) {
          this.hideControlsWithDelay();
          return;
        }
        this.player.toggleControls(false);
      }, this.config.player.controlsTimeout);
    }
  }

  /**
   * Show controls immediately
   */
  showControls() {
    if (this.player) {
      clearTimeout(this.timeouts.controlTimeout);
      this.player.toggleControls(true);
    }
  }

  /**
   * Hide overlay play button
   */
  hideOverlayPlayButton() {
    // Try multiple selectors to find the overlay button
    const overlaySelectors = [
      '.plyr__control--overlaid[data-plyr="play"]',
      '.plyr__control.plyr__control--overlaid',
      '[data-plyr="play"].plyr__control--overlaid'
    ];
    
    let overlayButton = null;
    for (const selector of overlaySelectors) {
      overlayButton = document.querySelector(selector);
      if (overlayButton) break;
    }
    
    console.log('Hiding overlay button:', overlayButton); // Debug log
    if (overlayButton) {
      overlayButton.classList.add('hidden');
      // Also try adding plyr's own hiding class
      overlayButton.setAttribute('hidden', '');
    }
  }

  /**
   * Show overlay play button
   */
  showOverlayPlayButton() {
    // Try multiple selectors to find the overlay button
    const overlaySelectors = [
      '.plyr__control--overlaid[data-plyr="play"]',
      '.plyr__control.plyr__control--overlaid',
      '[data-plyr="play"].plyr__control--overlaid'
    ];
    
    let overlayButton = null;
    for (const selector of overlaySelectors) {
      overlayButton = document.querySelector(selector);
      if (overlayButton) break;
    }
    
    console.log('Showing overlay button:', overlayButton); // Debug log
    if (overlayButton) {
      overlayButton.classList.remove('hidden');
      // Also remove plyr's own hiding attribute
      overlayButton.removeAttribute('hidden');
    }
  }

  /**
   * Initialize overlay play button state
   */
  initializeOverlayPlayButton() {
    // Show overlay play button initially (when video is not playing)
    this.showOverlayPlayButton();
  }

  /**
   * Toggle play/pause on click
   */
  togglePlay(event) {
    event.preventDefault();
    
    if (!event.target.classList.contains("plyr__poster")) return;

    const isTouchDevice = event.pointerType === "touch" || event.pointerType === "pen";
    
    if (this.player && this.player.playing) {
      if (isTouchDevice && !this.state.areControlsVisible) {
        this.showControls();
        this.hideControlsWithDelay();
      } else {
        this.player.pause();
      }
    } else if (this.player && !this.player.playing) {
      this.player.play();
    }
  }

  /**
   * Check if mouse is connected (non-touch device)
   */
  isMouseConnected() {
    return window.matchMedia("(pointer: fine)").matches;
  }

  /**
   * Get fast forward button HTML
   */
  getFastForwardHTML() {
    return `<button type="button" aria-pressed="false">
      <svg xmlns="http://www.w3.org/2000/svg" height="34px" viewBox="0 -960 960 960" width="34px" fill="#e8eaed">
        <path d="M360-320v-180h-60v-60h120v240h-60Zm140 0q-17 0-28.5-11.5T460-360v-160q0-17 11.5-28.5T500-560h80q17 0 28.5 11.5T620-520v160q0 17-11.5 28.5T580-320h-80Zm20-60h40v-120h-40v120ZM480-80q-75 0-140.5-28.5t-114-77q-48.5-48.5-77-114T120-440q0-75 28.5-140.5t77-114q48.5-48.5 114-77T480-800h6l-62-62 56-58 160 160-160 160-56-58 62-62h-6q-117 0-198.5 81.5T200-440q0 117 81.5 198.5T480-160q117 0 198.5-81.5T760-440h80q0 75-28.5 140.5t-77 114q-48.5 48.5-114 77T480-80Z"/>
      </svg>
      <span class="plyr__sr-only">İleri Sar</span>
    </button>`;
  }

  /**
   * Get fast rewind button HTML
   */
  getFastRewindHTML() {
    return `<button type="button" aria-pressed="false">
      <svg xmlns="http://www.w3.org/2000/svg" height="34px" viewBox="0 -960 960 960" width="34px" fill="#e8eaed">
        <path d="M480-80q-75 0-140.5-28.5t-114-77q-48.5-48.5-77-114T120-440h80q0 117 81.5 198.5T480-160q117 0 198.5-81.5T760-440q0-117-81.5-198.5T480-720h-6l62 62-56 58-160-160 160-160 56 58-62 62h6q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-440q0 75-28.5 140.5t-77 114q-48.5 48.5-114 77T480-80ZM360-320v-180h-60v-60h120v240h-60Zm140 0q-17 0-28.5-11.5T460-360v-160q0-17 11.5-28.5T500-560h80q17 0 28.5 11.5T620-520v160q0 17-11.5 28.5T580-320h-80Zm20-60h40v-120h-40v120Z"/>
      </svg>
      <span class="plyr__sr-only">Geri Sar</span>
    </button>`;
  }

  /**
   * Utility: Create DOM element
   */
  createElement(tag, className, innerHTML = '') {
    const element = document.createElement(tag);
    if (className) element.classList.add(className);
    if (innerHTML) element.innerHTML = innerHTML;
    return element;
  }

  /**
   * Utility: Hide element
   */
  hideElement(selector) {
    const element = document.querySelector(selector);
    if (element) element.style.display = "none";
  }

  /**
   * Utility: Add class to element
   */
  addClassToElement(selector, className) {
    const element = document.querySelector(selector);
    if (element) element.classList.add(className);
  }

  /**
   * Utility: Move elements to top menu
   */
  moveElementsToTopMenu(selectors) {
    if (!this.elements.topMenuContainer) return;
    
    selectors.forEach(selector => {
      const element = document.querySelector(selector);
      if (element) {
        this.elements.topMenuContainer.appendChild(element);
      }
    });
  }

  /**
   * Utility: Toggle element visibility
   */
  toggleElementVisibility(element, visible) {
    if (!element) return;
    
    if (visible) {
      element.classList.remove("hidden");
    } else {
      element.classList.add("hidden");
    }
  }

  /**
   * Setup keyboard controls
   */
  setupKeyboardControls() {
    document.addEventListener("keydown", (event) => {
      // Skip if modal is open
      const modal = document.querySelector(".modal");
      if (modal && modal.classList.contains("show")) return;

      // Skip if input is focused
      const activeElement = document.activeElement;
      if (activeElement.tagName === "INPUT" || activeElement.tagName === "TEXTAREA") return;

      // Skip if modifier keys are pressed
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;

      switch (event.key) {
        case " ":
          this.player.togglePlay();
          break;
        case "ArrowRight":
          this.fastForward();
          break;
        case "ArrowLeft":
          this.fastRewind();
          break;
        case "ArrowUp":
          this.player.volume += 0.1;
          break;
        case "ArrowDown":
          this.player.volume -= 0.1;
          break;
        case "Escape":
          if (this.player.fullscreen.active) {
            this.player.fullscreen.exit();
          }
          break;
        case "m":
          this.player.muted = !this.player.muted;
          break;
        case "f":
          this.player.fullscreen.toggle();
          break;
      }
    });
  }

  /**
   * Load settings from localStorage
   */
  loadLocalStorageSettings() {
    try {
      const savedSize = localStorage.getItem("captionSize");
      if (savedSize) {
        this.captionSettings.currentSize = JSON.parse(savedSize);
      }

      const savedTextColor = localStorage.getItem("captionTextColor");
      if (savedTextColor) {
        this.captionSettings.currentTextColor = JSON.parse(savedTextColor);
      }

      const savedBackgroundColor = localStorage.getItem("captionBackgroundColor");
      if (savedBackgroundColor) {
        this.captionSettings.currentBackgroundColor = JSON.parse(savedBackgroundColor);
      }
    } catch (error) {
      console.warn("Failed to load settings from localStorage:", error);
    }
  }
}

/**
 * Caption Settings Manager
 */
class CaptionSettings {
  constructor() {
    this.sizes = [
      {percentage: 25, fontSize: "12px"},
      {percentage: 50, fontSize: "18px"},
      {percentage: 75, fontSize: "24px"},
      {percentage: 100, fontSize: "30px"},
      {percentage: 150, fontSize: "36px"},
      {percentage: 200, fontSize: "42px"},
      {percentage: 300, fontSize: "54px"}
    ];

    this.sizesFullscreen = [
      {percentage: 25, fontSize: "18px"},
      {percentage: 50, fontSize: "24px"},
      {percentage: 75, fontSize: "30px"},
      {percentage: 100, fontSize: "36px"},
      {percentage: 150, fontSize: "42px"},
      {percentage: 200, fontSize: "54px"},
      {percentage: 300, fontSize: "66px"}
    ];

    this.colors = [
      {hex: "#ffffff", colorText: "Beyaz"},
      {hex: "#ffff00", colorText: "Sarı"},
      {hex: "#00ff00", colorText: "Yeşil"},
      {hex: "#00ffff", colorText: "Camgöbeği"},
      {hex: "#0000ff", colorText: "Mavi"},
      {hex: "#ff00ff", colorText: "Pembe"},
      {hex: "#ff0000", colorText: "Kırmızı"},
      {hex: "#000000", colorText: "Siyah"}
    ];

    this.currentSize = {percentage: 50, fontSize: "18px"};
    this.currentTextColor = {hex: "#ffffff", colorText: "Beyaz"};
    this.currentBackgroundColor = {hex: "#000000", colorText: "Siyah"};
  }

  /**
   * Get appropriate sizes based on fullscreen state
   */
  getSizes(isFullscreen = false) {
    return isFullscreen ? this.sizesFullscreen : this.sizes;
  }

  /**
   * Set caption size
   */
  setSize(size, showPlaceholder = false) {
    this.currentSize = size;
    const captionDiv = document.querySelector(".plyr__captions");
    if (captionDiv) {
      captionDiv.style.fontSize = size.fontSize;
    }
    
    this.updateSizeRadioButtons();
    this.updateSelectedSizeDisplay();
    this.saveToLocalStorage("captionSize", size);
    
    if (showPlaceholder) {
      this.showPlaceholderCaption();
    }
  }

  /**
   * Set caption text color
   */
  setTextColor(color, showPlaceholder = false) {
    this.currentTextColor = color;
    
    // Apply text color styling
    let style = document.getElementById("caption-text-color");
    if (style) style.remove();
    
    style = document.createElement("style");
    style.id = "caption-text-color";
    style.innerHTML = `.plyr__captions .plyr__caption { color: ${color.hex} !important; }`;
    document.head.appendChild(style);
    
    this.updateTextColorRadioButtons();
    this.updateSelectedTextColorDisplay();
    this.saveToLocalStorage("captionTextColor", color);
    
    if (showPlaceholder) {
      this.showPlaceholderCaption();
    }
  }

  /**
   * Set caption background color
   */
  setBackgroundColor(color, showPlaceholder = false) {
    this.currentBackgroundColor = color;
    
    // Apply background color styling
    let style = document.getElementById("caption-background-color");
    if (style) style.remove();
    
    style = document.createElement("style");
    style.id = "caption-background-color";
    style.innerHTML = `.plyr__captions .plyr__caption { background-color: ${color.hex} !important; }`;
    document.head.appendChild(style);
    
    this.updateBackgroundColorRadioButtons();
    this.saveToLocalStorage("captionBackgroundColor", color);
    
    if (showPlaceholder) {
      this.showPlaceholderCaption();
    }
  }

  /**
   * Update size radio buttons state
   */
  updateSizeRadioButtons() {
    const buttons = document.querySelectorAll(".caption_size_radio");
    buttons.forEach(button => {
      const isSelected = button.getAttribute("value") == this.currentSize.percentage;
      button.setAttribute("aria-checked", isSelected ? "true" : "false");
    });
  }

  /**
   * Update text color radio buttons state
   */
  updateTextColorRadioButtons() {
    const buttons = document.querySelectorAll(".caption_text_color_radio");
    buttons.forEach(button => {
      const isSelected = button.getAttribute("value") === this.currentTextColor.hex;
      button.setAttribute("aria-checked", isSelected ? "true" : "false");
    });
  }

  /**
   * Update background color radio buttons state
   */
  updateBackgroundColorRadioButtons() {
    const buttons = document.querySelectorAll(".caption_background_color_radio");
    buttons.forEach(button => {
      const isSelected = button.getAttribute("value") === this.currentBackgroundColor.hex;
      button.setAttribute("aria-checked", isSelected ? "true" : "false");
    });
  }

  /**
   * Update selected size display
   */
  updateSelectedSizeDisplay() {
    const selectedElement = document.getElementById("selected-caption-size");
    if (selectedElement) {
      selectedElement.innerHTML = `%${this.currentSize.percentage}`;
    }
  }

  /**
   * Update selected text color display
   */
  updateSelectedTextColorDisplay() {
    const selectedElement = document.getElementById("selected-caption-text-color");
    if (selectedElement) {
      selectedElement.innerHTML = this.currentTextColor.colorText;
    }
  }

  /**
   * Show placeholder caption for preview
   */
  showPlaceholderCaption() {
    // Remove existing placeholder
    const existing = document.getElementById("dummy-caption");
    if (existing) existing.remove();

    // Only show if menu is open
    const player = document.querySelector(".plyr");
    if (!player || !player.classList.contains("plyr--menu-open")) return;

    const captionDiv = document.querySelector(".plyr__captions");
    if (!captionDiv) return;

    // Check if there are active captions
    const activeCaptions = captionDiv.querySelectorAll(".plyr__caption");
    const hasActiveCaptions = Array.from(activeCaptions).some(caption => 
      caption.innerHTML.trim() !== "" && caption.id !== "dummy-caption"
    );
    
    if (hasActiveCaptions) return;

    // Create placeholder
    const placeholder = document.createElement("span");
    placeholder.classList.add("plyr__caption");
    placeholder.id = "dummy-caption";
    placeholder.innerHTML = "Altyazı böyle görünecek";
    captionDiv.appendChild(placeholder);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      const dummy = document.getElementById("dummy-caption");
      if (dummy) dummy.remove();
    }, 5000);
  }

  /**
   * Setup caption settings menu (simplified version)
   */
  setupMenu() {
    // This would contain the complex menu setup from the original code
    // For now, it's simplified
    console.log("Caption settings menu setup");
  }

  /**
   * Save setting to localStorage
   */
  saveToLocalStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`Failed to save ${key} to localStorage:`, error);
    }
  }
}

/**
 * Utility function to format duration
 */
function durationToTime(seconds) {
  if (seconds < 3600) {
    return new Date(seconds * 1000).toISOString().substring(14, 19);
  } else {
    return new Date(seconds * 1000).toISOString().substring(11, 19);
  }
}

/**
 * Global toggle play function for backward compatibility
 */
function togglePlay(event) {
  if (window.bookVideoPlayer) {
    window.bookVideoPlayer.togglePlay(event);
  }
}

// Initialize with default configuration
const defaultTopicListCallback = function () {
  console.log("Topic list requested");
  alert("Konu başlıkları");
};

// Create global player instance
let bookVideoPlayer;

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", function () {
  window.bookVideoPlayer = new BookVideoPlayer({
    callbacks: {
      onTopicListClick: defaultTopicListCallback,
      onPlayerReady: (player) => {
        const duration = player.duration;
        console.log("Player ready. Duration:", duration);
        console.log("Duration formatted:", durationToTime(duration));
      }
    }
  });

  window.bookVideoPlayer.init();
});

// Add click event listener for video poster
document.addEventListener("click", togglePlay);
