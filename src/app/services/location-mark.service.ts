import { Injectable, signal } from '@angular/core';
import { LocationMark, SearchFilters } from '../models/location-mark.model';

@Injectable({
  providedIn: 'root'
})
export class LocationMarkService {
  private marks = signal<LocationMark[]>([]);
  
  constructor() {
    // Load from localStorage on initialization
    this.loadFromStorage();
  }

  get marks$() {
    return this.marks.asReadonly();
  }

  addMark(mark: Omit<LocationMark, 'id' | 'createdAt' | 'updatedAt'>): LocationMark {
    const newMark: LocationMark = {
      ...mark,
      id: this.generateId(),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const currentMarks = this.marks();
    this.marks.set([...currentMarks, newMark]);
    this.saveToStorage();
    return newMark;
  }

  updateMark(id: string, updates: Partial<Omit<LocationMark, 'id' | 'createdAt'>>): LocationMark | null {
    const currentMarks = this.marks();
    const markIndex = currentMarks.findIndex(mark => mark.id === id);
    
    if (markIndex === -1) return null;
    
    const updatedMark: LocationMark = {
      ...currentMarks[markIndex],
      ...updates,
      updatedAt: new Date()
    };
    
    const newMarks = [...currentMarks];
    newMarks[markIndex] = updatedMark;
    this.marks.set(newMarks);
    this.saveToStorage();
    return updatedMark;
  }

  deleteMark(id: string): boolean {
    const currentMarks = this.marks();
    const filteredMarks = currentMarks.filter(mark => mark.id !== id);
    
    if (filteredMarks.length === currentMarks.length) return false;
    
    this.marks.set(filteredMarks);
    this.saveToStorage();
    return true;
  }

  getMark(id: string): LocationMark | null {
    return this.marks().find(mark => mark.id === id) || null;
  }

  searchMarks(filters: SearchFilters): LocationMark[] {
    let results = this.marks();

    if (filters.title) {
      results = results.filter(mark => 
        mark.title.toLowerCase().includes(filters.title!.toLowerCase())
      );
    }

    if (filters.category) {
      results = results.filter(mark => 
        mark.category.toLowerCase().includes(filters.category!.toLowerCase())
      );
    }

    if (filters.locationArea) {
      const { center, radius } = filters.locationArea;
      results = results.filter(mark => {
        const distance = this.calculateDistance(
          center.lat, center.lng,
          mark.latitude, mark.longitude
        );
        return distance <= radius;
      });
    }

    return results;
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem('location-marks');
      if (stored) {
        const marks = JSON.parse(stored).map((mark: any) => ({
          ...mark,
          createdAt: new Date(mark.createdAt),
          updatedAt: new Date(mark.updatedAt)
        }));
        this.marks.set(marks);
      }
    } catch (error) {
      console.error('Error loading marks from storage:', error);
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem('location-marks', JSON.stringify(this.marks()));
    } catch (error) {
      console.error('Error saving marks to storage:', error);
    }
  }
}