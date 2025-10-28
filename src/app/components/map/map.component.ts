import { Component, ElementRef, ViewChild, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LocationMarkService } from '../../services/location-mark.service';
import { LocationMark } from '../../models/location-mark.model';

declare var L: any;

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="map-container">
      <div #mapElement class="map"></div>
      <div class="map-controls">
        <button (click)="centerOnUserLocation()" class="control-btn">
          📍 My Location
        </button>
        <button (click)="toggleMarkingMode()" class="control-btn" [class.active]="markingMode()">
          {{ markingMode() ? '✋ Stop Marking' : '📍 Mark Location' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .map-container {
      position: relative;
      width: 100%;
      height: 500px;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    
    .map {
      width: 100%;
      height: 100%;
    }
    
    .map-controls {
      position: absolute;
      top: 10px;
      right: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      z-index: 1000;
    }
    
    .control-btn {
      background: white;
      border: 1px solid #ddd;
      border-radius: 6px;
      padding: 8px 12px;
      cursor: pointer;
      font-size: 12px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      transition: all 0.2s ease;
      min-height: 44px; /* Touch-friendly minimum size */
      display: flex;
      align-items: center;
      justify-content: center;
      white-space: nowrap;
    }
    
    .control-btn:hover {
      background: #f5f5f5;
      transform: translateY(-1px);
    }
    
    .control-btn.active {
      background: #007bff;
      color: white;
      border-color: #007bff;
    }

    /* Mobile responsive styles */
    @media (max-width: 768px) {
      .map-container {
        height: 400px;
        border-radius: 4px;
      }
      
      .map-controls {
        top: 8px;
        right: 8px;
        gap: 6px;
      }
      
      .control-btn {
        padding: 10px 14px;
        font-size: 11px;
        min-height: 48px;
        border-radius: 8px;
        box-shadow: 0 3px 6px rgba(0, 0, 0, 0.15);
      }
      
      .control-btn:hover {
        transform: none; /* Disable hover effects on mobile */
      }
    }

    @media (max-width: 480px) {
      .map-container {
        height: 350px;
        border-radius: 0;
        box-shadow: none;
      }
      
      .map-controls {
        top: 6px;
        right: 6px;
        gap: 4px;
      }
      
      .control-btn {
        padding: 12px 16px;
        font-size: 10px;
        min-height: 52px;
        border-radius: 10px;
      }
    }

    /* Landscape mobile orientation */
    @media (max-width: 768px) and (orientation: landscape) {
      .map-container {
        height: 300px;
      }
    }

    /* Popup styles for mobile */
    .marker-popup {
      max-width: 280px;
    }
    
    .popup-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
    }
    
    .popup-actions button {
      padding: 8px 12px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s ease;
    }
    
    .edit-btn {
      background: #28a745;
      color: white;
    }
    
    .delete-btn {
      background: #dc3545;
      color: white;
    }
    
    .share-btn {
      background: #17a2b8;
      color: white;
    }
    
    @media (max-width: 480px) {
      .marker-popup {
        max-width: 250px;
      }
      
      .popup-actions {
        gap: 6px;
      }
      
      .popup-actions button {
        padding: 10px 14px;
        font-size: 11px;
        min-height: 44px;
      }
    }
  `]
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapElement', { static: true }) mapElement!: ElementRef;
  
  private map: any;
  private markers: any[] = [];
  private clickHandler: any;
  
  markingMode = signal(false);
  
  constructor(private locationMarkService: LocationMarkService) {}
  
  get marks() {
    return this.locationMarkService.marks$;
  }

  ngOnInit(): void {
    this.initializeMap();
    this.loadExistingMarks();
    
    // Make methods available globally for popup buttons
    (window as any).editMark = (id: string) => this.editMark(id);
    (window as any).deleteMark = (id: string) => this.deleteMark(id);
    (window as any).shareMark = (id: string) => this.shareMark(id);
  }

  ngOnDestroy(): void {
    if (this.clickHandler) {
      this.map.off('click', this.clickHandler);
    }
  }

  private initializeMap(): void {
    // Initialize Leaflet map
    this.map = L.map(this.mapElement.nativeElement).setView([40.7128, -74.0060], 10);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);
  }

  private loadExistingMarks(): void {
    this.marks().forEach(mark => {
      this.addMarkerToMap(mark);
    });
  }

  private addMarkerToMap(mark: LocationMark): void {
    const marker = L.marker([mark.latitude, mark.longitude])
      .addTo(this.map)
      .bindPopup(`
        <div class="marker-popup">
          <h4>${mark.title}</h4>
          <p><strong>Category:</strong> ${mark.category}</p>
          <p><strong>Description:</strong> ${mark.description}</p>
          <div class="popup-actions">
            <button onclick="window.editMark('${mark.id}')" class="edit-btn">Edit</button>
            <button onclick="window.deleteMark('${mark.id}')" class="delete-btn">Delete</button>
            <button onclick="window.shareMark('${mark.id}')" class="share-btn">Share</button>
          </div>
        </div>
      `);
    
    this.markers.push(marker);
  }

  centerOnUserLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          this.map.setView([latitude, longitude], 15);
        },
        (error) => {
          console.error('Error getting user location:', error);
          alert('Unable to get your location. Please check your browser permissions.');
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  }

  toggleMarkingMode(): void {
    this.markingMode.set(!this.markingMode());
    
    if (this.markingMode()) {
      this.enableMarkingMode();
    } else {
      this.disableMarkingMode();
    }
  }

  private enableMarkingMode(): void {
    this.clickHandler = (e: any) => {
      const { lat, lng } = e.latlng;
      this.openMarkForm(lat, lng);
    };
    
    this.map.on('click', this.clickHandler);
    this.map.getContainer().style.cursor = 'crosshair';
  }

  private disableMarkingMode(): void {
    if (this.clickHandler) {
      this.map.off('click', this.clickHandler);
      this.clickHandler = null;
    }
    this.map.getContainer().style.cursor = '';
  }

  private openMarkForm(lat: number, lng: number): void {
    const title = prompt('Enter mark title:');
    if (!title) return;
    
    const category = prompt('Enter category:');
    if (!category) return;
    
    const description = prompt('Enter description:');
    if (!description) return;
    
    const newMark = this.locationMarkService.addMark({
      title,
      category,
      description,
      latitude: lat,
      longitude: lng
    });
    
    this.addMarkerToMap(newMark);
    this.markingMode.set(false);
    this.disableMarkingMode();
  }

  // Methods to be called from popup buttons
  editMark(id: string): void {
    const mark = this.locationMarkService.getMark(id);
    if (!mark) return;
    
    const newTitle = prompt('Enter new title:', mark.title);
    if (newTitle === null) return;
    
    const newCategory = prompt('Enter new category:', mark.category);
    if (newCategory === null) return;
    
    const newDescription = prompt('Enter new description:', mark.description);
    if (newDescription === null) return;
    
    this.locationMarkService.updateMark(id, {
      title: newTitle,
      category: newCategory,
      description: newDescription
    });
    
    this.refreshMap();
  }

  deleteMark(id: string): void {
    if (confirm('Are you sure you want to delete this mark?')) {
      this.locationMarkService.deleteMark(id);
      this.refreshMap();
    }
  }

  shareMark(id: string): void {
    const mark = this.locationMarkService.getMark(id);
    if (!mark) return;
    
    const shareData = {
      title: mark.title,
      text: `${mark.title} - ${mark.description}`,
      url: `https://www.google.com/maps?q=${mark.latitude},${mark.longitude}`
    };
    
    if (navigator.share) {
      navigator.share(shareData);
    } else {
      // Fallback: copy to clipboard
      const shareText = `${mark.title}\n${mark.description}\nLocation: https://www.google.com/maps?q=${mark.latitude},${mark.longitude}`;
      navigator.clipboard.writeText(shareText).then(() => {
        alert('Mark details copied to clipboard!');
      });
    }
  }

  private refreshMap(): void {
    // Clear existing markers
    this.markers.forEach(marker => this.map.removeLayer(marker));
    this.markers = [];
    
    // Reload marks
    this.loadExistingMarks();
  }
}
