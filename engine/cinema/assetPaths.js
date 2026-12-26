// engine/cinema/assetPaths.js — Proje içi yapılandırılabilir varlık kök yolu (HyperFrames statik sunucu uyumlu)

let _assetBaseUrl = './assets';

export function setAssetBaseUrl(baseUrl) {
  if (typeof baseUrl === 'string' && baseUrl.trim()) {
    _assetBaseUrl = baseUrl.replace(/\/+$/, '');
  }
}

export function getAssetBaseUrl() {
  return _assetBaseUrl;
}

/**
 * Göreli varlık yolunu proje-içi statik sunucu URL'sine çevirir.
 * Örn: resolveAssetUrl('textures/hdri/warm_interior.hdr') -> './assets/textures/hdri/warm_interior.hdr'
 */
export function resolveAssetUrl(relPath) {
  if (!relPath) return _assetBaseUrl;
  if (/^(https?:|data:|blob:|\/)/i.test(relPath)) return relPath;
  const clean = String(relPath).replace(/^\.?\//, '');
  return `${_assetBaseUrl}/${clean}`;
}
