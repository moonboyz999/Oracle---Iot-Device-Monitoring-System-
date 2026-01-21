import CryptoJS from 'crypto-js';

export class TuyaSignatureHelper {
  /**
   * Generate Tuya API signature for authentication
   */
  static generateSignature(
    method: string,
    url: string,
    headers: Record<string, string>,
    body: string,
    clientId: string,
    secret: string,
    timestamp: string,
    nonce: string
  ): string {
    // Create string to sign
    const stringToSign = [
      method.toUpperCase(),
      CryptoJS.SHA256(body || '').toString(),
      this.formatHeaders(headers),
      url
    ].join('\n');

    // Create signature string
    const signatureString = clientId + timestamp + nonce + stringToSign;
    
    // Generate HMAC-SHA256 signature
    const signature = CryptoJS.HmacSHA256(signatureString, secret).toString().toUpperCase();
    
    return signature;
  }

  /**
   * Format headers for signature generation
   */
  private static formatHeaders(headers: Record<string, string>): string {
    const sortedHeaders = Object.keys(headers)
      .sort()
      .map(key => `${key}:${headers[key]}`)
      .join('\n');
    
    return sortedHeaders;
  }

  /**
   * Generate nonce (random string)
   */
  static generateNonce(): string {
    return CryptoJS.lib.WordArray.random(16).toString();
  }

  /**
   * Get current timestamp
   */
  static getTimestamp(): string {
    return Math.floor(Date.now()).toString();
  }
}

/**
 * Install crypto-js if not already installed:
 * npm install crypto-js
 * npm install @types/crypto-js --save-dev
 */