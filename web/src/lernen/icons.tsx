/** Bilder für Auswahl-Aufgaben: einheitliche Linien-Icons (Lucide), Name aus den Inhaltsdaten. */
import {
  Apple, Baby, Banknote, Beer, Bike, Bus, Cake, Calendar, Car, Carrot, Cat, Cherry, Clock, Coffee, CreditCard, Croissant, Dog, Egg, Fish,
  Gift, GlassWater, Grape, Heart, Home, Hospital, IceCreamCone, Key, Landmark, Laptop, Mail, MapPin, Milk, Moon, Music, Pill, Pizza,
  Plane, Salad, Sandwich, School, ShoppingBag, ShoppingCart, Shirt, Smartphone, Soup, Store, Sun, Sunrise, Sunset, Ticket, Train,
  Umbrella, User, Users, Utensils, Wine, Briefcase, Phone, Book, Hotel, Snowflake, CloudRain, Bed, Stethoscope, Citrus, Sandwich as Brot,
  Thermometer, Tag, Wallet, Building2, Hammer, Map, Navigation, Bath, Footprints, Glasses, Watch, Armchair, Flower2, Trees, Sofa, Coins,
  Euro, Percent, Scale, Ruler, Hourglass, PartyPopper, Handshake, Frown, Smile, Meh, Angry, HeartCrack, Laugh, Brain, Dumbbell, Film,
  Gamepad2, Newspaper, Plug, Wifi, Mic, Headphones, Printer, Monitor, Mountain, Waves, Beef, Drumstick, Wheat, TrainFront,
} from 'lucide-react';
import type { ComponentType } from 'react';

type Icon = ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>;

export const BILDER: Record<string, Icon> = {
  Apple, Baby, Banknote, Beer, Bike, Bus, Cake, Calendar, Car, Carrot, Cat, Cherry, Clock, Coffee, CreditCard, Croissant, Dog, Egg, Fish,
  Gift, GlassWater, Grape, Heart, Home, Hospital, IceCreamCone, Key, Landmark, Laptop, Mail, MapPin, Milk, Moon, Music, Pill, Pizza,
  Plane, Salad, Sandwich, School, ShoppingBag, ShoppingCart, Shirt, Smartphone, Soup, Store, Sun, Sunrise, Sunset, Ticket, Train,
  Umbrella, User, Users, Utensils, Wine, Briefcase, Phone, Book, Hotel, Snowflake, CloudRain, Bed, Stethoscope, Citrus, Brot,
  Thermometer, Tag, Wallet, Building2, Hammer, Map, Navigation, Bath, Footprints, Glasses, Watch, Armchair, Flower2, Trees, Sofa, Coins,
  Euro, Percent, Scale, Ruler, Hourglass, PartyPopper, Handshake, Frown, Smile, Meh, Angry, HeartCrack, Laugh, Brain, Dumbbell, Film,
  Gamepad2, Newspaper, Plug, Wifi, Mic, Headphones, Printer, Monitor, Mountain, Waves, Beef, Drumstick, Wheat, TrainFront,
};

export function Bild({ name, size = 28 }: { name?: string; size?: number }) {
  const I = name ? BILDER[name] : undefined;
  return I ? <I size={size} strokeWidth={1.5} aria-hidden /> : null;
}
