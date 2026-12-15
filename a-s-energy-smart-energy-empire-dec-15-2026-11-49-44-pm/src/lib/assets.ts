export const ASSET_PATHS = {
  authBackdrop: '/src/assets/images/iron_auth_backdrop_1797326104561.jpg',
  excavator: '/src/assets/images/machinery_excavator_1797326105468.jpg',
  hauler: '/src/assets/images/machinery_hauler_1797326104680.jpg',
  crane: '/src/assets/images/machinery_crane_1797326104279.jpg',
  tunnel: '/src/assets/images/machinery_tunnel_rig_1797326106284.jpg',
  teamSunset: '/src/assets/images/iron_team_sunset_1797326105777.jpg',
} as const;

export function getMachineryImage(key: 'excavator' | 'hauler' | 'crane' | 'tunnel'): string {
  return ASSET_PATHS[key];
}
