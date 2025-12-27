import { chromium, BrowserContext, Page, Frame } from 'playwright';
import { BotConfig } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class BrowserAutomation {
  private config: BotConfig;
  private context: BrowserContext | null = null;
  private gamePage: Page | null = null;
  private baseSitePage: Page | null = null;

  constructor(config: BotConfig) {
    this.config = config;
  }

  /**
   * Launch persistent Chrome browser with automation
   */
  async launch(): Promise<{ context: BrowserContext; gamePage: Page }> {
    console.log('🚀 Launching Chrome browser...');

    // Prepare user data directory
    this.prepareUserDataDir();

    try {
      // Launch persistent context
      this.context = await chromium.launchPersistentContext(
        this.config.chromeUserDataDir,
        {
          channel: 'chrome',
          headless: false,
          slowMo: this.config.slowMoMs,
          viewport: null,
          args: [
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-blink-features=AutomationControlled',
            '--disable-dev-shm-usage',
            '--disable-session-crashed-bubble',
            '--restore-last-session=false',
          ],
        }
      );

      // Override navigator.webdriver
      await this.context.addInitScript(() => {
        Object.defineProperty(navigator, 'webdriver', {
          get: () => false,
        });
      });

      // Get or create page
      const pages = this.context.pages();
      this.gamePage = pages.length > 0 ? pages[0] : await this.context.newPage();

      console.log('✅ Browser launched successfully');

      return { context: this.context, gamePage: this.gamePage };
    } catch (error) {
      console.error('❌ Failed to launch browser:', error);
      throw error;
    }
  }

  /**
   * Perform login flow
   */
  async login(page: Page): Promise<void> {
    console.log('🔐 Logging in...');

    try {
      // Navigate to login page
      await page.goto(this.config.loginUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await this.sleep(this.config.pageReadyWaitMs);

      // Close cookie banners and popups
      await this.closeCookieBanners(page);

      // Find and fill username field
      const userField = page.locator(`text=${this.config.selectors.loginUserLabel}`).first();
      await userField.waitFor({ state: 'visible', timeout: this.config.clickTimeoutMs });

      const userInput = await userField.locator('..').locator('input').first();
      await userInput.fill(this.config.email);
      console.log('✅ Email filled');

      // Find and fill password field
      const passField = page.locator(`text=${this.config.selectors.loginPassLabel}`).first();
      await passField.waitFor({ state: 'visible', timeout: this.config.clickTimeoutMs });

      const passInput = await passField.locator('..').locator('input').first();
      await passInput.fill(this.config.password);
      console.log('✅ Password filled');

      // Check "Remember me" if available
      try {
        const rememberMe = page.locator('text=Recordarme').first();
        if (await rememberMe.isVisible({ timeout: 1000 })) {
          await rememberMe.click();
        }
      } catch {
        // Ignore if not found
      }

      // Click submit button
      const submitButton = page.locator(`button:has-text("${this.config.selectors.loginSubmit}")`).first();
      await submitButton.click();
      console.log('✅ Login button clicked');

      // Wait for login success
      await page.waitForFunction(
        (regex) => {
          const bodyText = document.body.innerText;
          return new RegExp(regex, 'i').test(bodyText);
        },
        this.config.selectors.loginDoneRegex,
        { timeout: 15000 }
      );

      console.log('✅ Login successful');
      await this.sleep(1000);
    } catch (error) {
      console.error('❌ Login failed:', error);
      throw error;
    }
  }

  /**
   * Navigate to Andar Bahar game table
   */
  async navigateToGame(page: Page): Promise<Page> {
    console.log('🎲 Navigating to Andar Bahar table...');

    try {
      // Wait for page to be ready
      await this.sleep(this.config.pageReadyWaitMs);

      // Click lobby button
      const lobbyButton = page.locator(this.config.selectors.lobbyButton).first();
      await lobbyButton.waitFor({ state: 'visible', timeout: this.config.clickTimeoutMs });
      await lobbyButton.click();
      console.log('✅ Lobby opened');
      await this.sleep(900);

      // Click Baccarat category
      const baccaratCategory = page.locator(this.config.selectors.lobbyBaccarat).first();
      await baccaratCategory.waitFor({ state: 'visible', timeout: this.config.clickTimeoutMs });
      await baccaratCategory.click();
      console.log('✅ Baccarat category selected');
      await this.sleep(900);

      // Click Andar Bahar table
      const tableButton = page.locator(this.config.selectors.lobbyTable).first();
      await tableButton.waitFor({ state: 'visible', timeout: this.config.clickTimeoutMs });
      await tableButton.click();
      console.log('✅ Andar Bahar table clicked');
      await this.sleep(1000);

      // Wait for game to load (new page/popup)
      const newPagePromise = this.context!.waitForEvent('page', { timeout: 15000 });
      const newPage = await newPagePromise;
      await newPage.waitForLoadState('networkidle', { timeout: 30000 });

      this.gamePage = newPage;
      this.baseSitePage = page;

      console.log('✅ Game loaded in new window');

      return newPage;
    } catch (error) {
      console.error('❌ Failed to navigate to game:', error);
      throw error;
    }
  }

  /**
   * Get the game frame (iframe containing the game)
   */
  async getGameFrame(page: Page): Promise<Frame | Page> {
    try {
      // Try to find iframe with results
      for (const frame of page.frames()) {
        const count = await frame.locator(this.config.selectors.resultList).count();
        if (count > 0) {
          return frame;
        }
      }

      // Fallback to main page
      return page;
    } catch {
      return page;
    }
  }

  /**
   * Open results panel if not already open
   */
  async openResultsPanel(scoped: Frame | Page): Promise<void> {
    try {
      const resultList = scoped.locator(this.config.selectors.resultList).first();
      const isVisible = await resultList.isVisible({ timeout: 500 });

      if (!isVisible) {
        const toggleButton = scoped.locator(this.config.selectors.resultsToggle).first();
        await toggleButton.click({ timeout: 1200 });
        await this.sleep(250);
        console.log('✅ Results panel opened');
      }
    } catch (error) {
      console.log('⚠️  Could not open results panel:', error);
    }
  }

  /**
   * Read top results from the game
   */
  async readTopResults(scoped: Frame | Page, count: number = 2): Promise<number[]> {
    try {
      const items = scoped.locator(this.config.selectors.resultList);
      const itemCount = await items.count();

      if (itemCount === 0) {
        return [];
      }

      const results: number[] = [];

      for (let i = 0; i < Math.min(count, itemCount); i++) {
        const text = await items.nth(i).innerText({ timeout: 800 });
        const number = this.extractNumber(text);

        if (number !== null) {
          results.push(number);
        }
      }

      return results;
    } catch (error) {
      console.error('❌ Failed to read results:', error);
      return [];
    }
  }

  /**
   * Read current balance from game panel
   */
  async readBalance(page: Page): Promise<number> {
    try {
      const section = page.locator('.account-panel__section').first();
      await section.waitFor({ state: 'visible', timeout: 5000 });

      const text = await section.innerText({ timeout: 2000 });

      // Extract balance (e.g., "$ 7,401.45")
      const matches = text.match(/\$\s*([\d.,]+)/);
      if (matches) {
        const raw = matches[1].replace(/,/g, '');
        return parseFloat(raw);
      }

      return 0;
    } catch (error) {
      console.error('❌ Failed to read balance:', error);
      return 0;
    }
  }

  /**
   * Close cookie banners and popups
   */
  private async closeCookieBanners(page: Page): Promise<void> {
    const selectors = [
      'button:has-text("Aceptar")',
      'button:has-text("Accept")',
      'button:has-text("OK")',
      '.cookie-banner button',
      '[class*="cookie"] button',
    ];

    for (const selector of selectors) {
      try {
        const button = page.locator(selector).first();
        if (await button.isVisible({ timeout: 500 })) {
          await button.click({ timeout: 1000 });
          await this.sleep(200);
        }
      } catch {
        // Ignore if not found
      }
    }
  }

  /**
   * Close session modals
   */
  async closeSessionModals(page: Page): Promise<void> {
    try {
      const button = page.locator('button[data-automation-locator="popup.button.resolve"]').first();

      for (let i = 0; i < 3; i++) {
        if (await button.isVisible({ timeout: 300 })) {
          await button.click({ timeout: 1200 });
          await this.sleep(250);
          console.log(`✅ Modal closed (${i + 1})`);
        } else {
          break;
        }
      }
    } catch (error) {
      // Ignore errors
    }
  }

  /**
   * Extract number from text (1-50)
   */
  private extractNumber(text: string): number | null {
    const match = text.match(/\d{1,2}/);
    if (!match) {
      return null;
    }

    const num = parseInt(match[0], 10);
    return num >= 1 && num <= 50 ? num : null;
  }

  /**
   * Prepare user data directory
   */
  private prepareUserDataDir(): void {
    const userDataDir = this.config.chromeUserDataDir;

    // Create directory if it doesn't exist
    if (!fs.existsSync(userDataDir)) {
      fs.mkdirSync(userDataDir, { recursive: true });
    }

    // Remove lock files
    const lockFiles = ['SingletonLock', 'SingletonCookie', 'SingletonSocket'];
    for (const lockFile of lockFiles) {
      const lockPath = path.join(userDataDir, lockFile);
      try {
        if (fs.existsSync(lockPath)) {
          fs.unlinkSync(lockPath);
        }
      } catch {
        // Ignore errors
      }
    }

    // Fix restore bubble
    const defaultDir = path.join(userDataDir, 'Default');
    const prefsPath = path.join(defaultDir, 'Preferences');

    if (!fs.existsSync(defaultDir)) {
      fs.mkdirSync(defaultDir, { recursive: true });
    }

    let prefs: any = {};

    if (fs.existsSync(prefsPath)) {
      try {
        const content = fs.readFileSync(prefsPath, 'utf-8');
        prefs = JSON.parse(content);
      } catch {
        prefs = {};
      }
    }

    prefs.profile = prefs.profile || {};
    prefs.profile.exit_type = 'Normal';
    prefs.profile.exited_cleanly = true;
    prefs.session = prefs.session || {};
    prefs.session.restore_on_startup = 0;

    try {
      fs.writeFileSync(prefsPath, JSON.stringify(prefs, null, 2), 'utf-8');
    } catch {
      // Ignore errors
    }
  }

  /**
   * Sleep helper
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Close browser
   */
  async close(): Promise<void> {
    if (this.context) {
      await this.context.close();
      this.context = null;
      this.gamePage = null;
      this.baseSitePage = null;
      console.log('✅ Browser closed');
    }
  }

  /**
   * Get game page
   */
  getGamePage(): Page | null {
    return this.gamePage;
  }

  /**
   * Get base site page
   */
  getBaseSitePage(): Page | null {
    return this.baseSitePage;
  }

  /**
   * Get context
   */
  getContext(): BrowserContext | null {
    return this.context;
  }
}
