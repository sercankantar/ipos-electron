export interface ElectronAPI {
  getDatabasePath: () => Promise<string>
  getAppVersion: () => Promise<string>
  generatePdf: (html: string) => Promise<number[] | Uint8Array | Buffer>
  isElectron: boolean
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI
  }
}

