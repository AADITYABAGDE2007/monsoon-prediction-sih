import { reverseGeocodeLocation } from './api';
import type { Language, LocationInfo } from '../context/AppContext';

export interface DetectedLocationResult {
  location: LocationInfo;
  distanceKm: number;
}

export function detectDeviceLocation(lang: Language): Promise<DetectedLocationResult> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      reject(
        new Error(
          lang === 'en'
            ? 'Location service is not supported on this browser.'
            : 'इस ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है।'
        )
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await reverseGeocodeLocation(latitude, longitude);
          if (!res?.location) {
            throw new Error(
              lang === 'en'
                ? 'Could not match your area. Please select manually.'
                : 'आपका क्षेत्र नहीं मिल सका। कृपया हाथ से चुनें।'
            );
          }
          const loc = res.location;
          resolve({
            location: {
              id: Number(loc.id ?? 0),
              state: loc.state,
              district: loc.district,
              block: loc.block,
              panchayat: loc.panchayat,
              block_id: loc.block_id,
              lat: Number(loc.lat),
              lon: Number(loc.lon),
            },
            distanceKm: Number(res.distance_km ?? 0),
          });
        } catch {
          reject(
            new Error(
              lang === 'en'
                ? 'Could not look up your village right now. Please try again.'
                : 'अभी आपका गाँव नहीं मिल सका। कृपया पुनः प्रयास करें।'
            )
          );
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              lang === 'en'
                ? 'Location permission was denied. Please allow location access in your browser or device settings.'
                : 'लोकेशन अनुमति बंद है। कृपया अपने मोबाइल या ब्राउज़र सेटिंग्स में लोकेशन चालू करें।'
            )
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              lang === 'en'
                ? 'Unable to read your device location. Turn on GPS/Location and try again.'
                : 'आपके डिवाइस की लोकेशन नहीं मिल सकी। कृपया GPS / लोकेशन चालू करके दोबारा प्रयास करें।'
            )
          );
        } else {
          reject(
            new Error(
              lang === 'en'
                ? 'Location request timed out. Please try again or pick manually.'
                : 'लोकेशन खोजने में समय लग गया। कृपया पुनः प्रयास करें या हाथ से चुनें।'
            )
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  });
}
