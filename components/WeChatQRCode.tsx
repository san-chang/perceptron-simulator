import React from 'react';
import { WechatOrCodeBase64 } from './WechatQrCodeBase64'; // Import the Base64 string

const WeChatQRCode: React.FC = () => {
  // Use the imported Base64 string. Trim it in case of leading/trailing whitespace from template literals.
  const qrCodeBase64: string = WechatOrCodeBase64.trim();

  const isPlaceholder = !qrCodeBase64 || !qrCodeBase64.startsWith("data:image");

  return (
    <div className="p-4 bg-[var(--bg-panel)] rounded-lg shadow-xl border border-[var(--border-panel)] text-center">
      <h4 className="text-md font-semibold text-[var(--text-accent-emerald)] mb-3">
        看技术看累了？<br />
        来我的公众号读读背后的故事吧。
      </h4>
      <div
        className="w-40 h-40 mx-auto bg-white border border-[var(--border-input)] flex items-center justify-center rounded-md overflow-hidden"
        aria-label="WeChat QR Code Section"
      >
        {isPlaceholder ? (
          <span className="text-[var(--text-secondary)] text-sm p-2 leading-tight">
            请在 <code>components/WechatQrCodeBase64.tsx</code> 文件中<br />
            将 <code>WechatOrCodeBase64</code> 常量<br />
            设置为您的二维码图片的<br />Base64 字符串。
            <br /><br />
            (Please set the <code>WechatOrCodeBase64</code> constant in <code>components/WechatQrCodeBase64.tsx</code> to your QR Code's Base64 string)
          </span>
        ) : (
          <img
            src={qrCodeBase64}
            alt="微信公众号二维码"
            className="w-full h-full object-contain"
          />
        )}
      </div>
      <p className="text-xs text-[var(--text-secondary)] mt-3">
        Feeling bored learning new tech?<br />
        Follow my WeChat Official Account to read the stories behind them (Chinese Only).
      </p>
    </div>
  );
};

export default WeChatQRCode;
