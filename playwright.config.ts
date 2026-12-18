import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'tests',testMatch:'*.e2e.ts',timeout:120000,workers:1,use:{baseURL:process.env.TEST_BASE_URL??'http://localhost:3000',headless:true,launchOptions:{executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}}});
