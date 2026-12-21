const urls = import.meta.glob<string>('../../assets/figma/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
})

const byName: Record<string, string> = Object.fromEntries(
  Object.entries(urls).map(([path, url]) => [path.split('/').pop()!.replace('.svg', ''), url]),
)

export type FigmaIconName =
  | 'barre_laterale_button' | 'dark_icon' | 'dashboard' | 'edit_icon' | 'envoyer_image_icon'
  | 'eyes' | 'faq' | 'ligth_icon' | 'location_icon' | 'Logo' | 'notification' | 'products'
  | 'robot_icon' | 'send_request_icon' | 'settings' | 'stocks' | 'store_icon' | 'support_icon'
  | 'system_icon' | 'upload_file_icon' | 'User' | 'welcomeimagesignin'

export function figmaAssetUrl(name: FigmaIconName): string {
  return byName[name]
}
