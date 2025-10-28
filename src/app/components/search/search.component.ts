import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LocationMarkService } from '../../services/location-mark.service';
import { LocationMark, SearchFilters } from '../../models/location-mark.model';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="search-container">
      <h3>Search Location Marks</h3>
      
      <div class="search-form">
        <div class="form-group">
          <label for="titleSearch">Search by Title:</label>
          <input 
            id="titleSearch"
            type="text" 
            [(ngModel)]="searchFilters.title" 
            placeholder="Enter title..."
            class="form-input"
          />
        </div>
        
        <div class="form-group">
          <label for="categorySearch">Search by Category:</label>
          <input 
            id="categorySearch"
            type="text" 
            [(ngModel)]="searchFilters.category" 
            placeholder="Enter category..."
            class="form-input"
          />
        </div>
        
        <div class="form-group">
          <label>
            <input 
              type="checkbox" 
              [(ngModel)]="enableLocationFilter"
              class="checkbox"
            />
            Filter by Location Area
          </label>
        </div>
        
        <div *ngIf="enableLocationFilter" class="location-filter">
          <div class="form-group">
            <label for="centerLat">Center Latitude:</label>
            <input 
              id="centerLat"
              type="number" 
              [(ngModel)]="searchFilters.locationArea!.center.lat" 
              step="0.000001"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <label for="centerLng">Center Longitude:</label>
            <input 
              id="centerLng"
              type="number" 
              [(ngModel)]="searchFilters.locationArea!.center.lng" 
              step="0.000001"
              class="form-input"
            />
          </div>
          
          <div class="form-group">
            <label for="radius">Radius (km):</label>
            <input 
              id="radius"
              type="number" 
              [(ngModel)]="searchFilters.locationArea!.radius" 
              min="0.1"
              step="0.1"
              class="form-input"
            />
          </div>
          
          <button (click)="useCurrentLocation()" class="btn btn-secondary">
            Use My Location
          </button>
        </div>
        
        <div class="search-actions">
          <button (click)="performSearch()" class="btn btn-primary">
            Search
          </button>
          <button (click)="clearSearch()" class="btn btn-secondary">
            Clear
          </button>
        </div>
      </div>
      
      <div *ngIf="searchResults().length > 0" class="search-results">
        <h4>Search Results ({{ searchResults().length }} found)</h4>
        <div class="results-list">
          <div *ngFor="let mark of searchResults()" class="result-item">
            <div class="mark-info">
              <h5>{{ mark.title }}</h5>
              <p class="category">{{ mark.category }}</p>
              <p class="description">{{ mark.description }}</p>
              <p class="coordinates">
                📍 {{ mark.latitude.toFixed(6) }}, {{ mark.longitude.toFixed(6) }}
              </p>
              <p class="date">Created: {{ mark.createdAt | date:'short' }}</p>
            </div>
            <div class="mark-actions">
              <button (click)="viewOnMap(mark)" class="btn btn-small">
                View on Map
              </button>
              <button (click)="shareMark(mark)" class="btn btn-small">
                Share
              </button>
              <button (click)="editMark(mark)" class="btn btn-small">
                Edit
              </button>
              <button (click)="deleteMark(mark)" class="btn btn-small btn-danger">
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div *ngIf="hasSearched() && searchResults().length === 0" class="no-results">
        <p>No marks found matching your search criteria.</p>
      </div>
    </div>
  `,
  styles: [`
    .search-container {
      background: white;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      margin-bottom: 20px;
    }
    
    .search-form {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    
    .form-group label {
      font-weight: 500;
      color: #333;
    }
    
    .form-input {
      padding: 8px 12px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 14px;
      min-height: 44px; /* Touch-friendly minimum size */
    }
    
    .form-input:focus {
      outline: none;
      border-color: #007bff;
      box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
    }
    
    .checkbox {
      margin-right: 8px;
      transform: scale(1.2); /* Larger checkbox for mobile */
    }
    
    .location-filter {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 4px;
      border: 1px solid #e9ecef;
    }
    
    .search-actions {
      display: flex;
      gap: 10px;
      margin-top: 10px;
      flex-wrap: wrap;
    }
    
    .btn {
      padding: 8px 16px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s ease;
      min-height: 44px; /* Touch-friendly minimum size */
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .btn-primary {
      background: #007bff;
      color: white;
    }
    
    .btn-primary:hover {
      background: #0056b3;
    }
    
    .btn-secondary {
      background: #6c757d;
      color: white;
    }
    
    .btn-secondary:hover {
      background: #545b62;
    }
    
    .btn-danger {
      background: #dc3545;
      color: white;
    }
    
    .btn-danger:hover {
      background: #c82333;
    }
    
    .btn-small {
      padding: 4px 8px;
      font-size: 12px;
      min-height: 36px;
    }
    
    .search-results {
      margin-top: 20px;
    }
    
    .results-list {
      display: flex;
      flex-direction: column;
      gap: 15px;
    }
    
    .result-item {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 15px;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: #f8f9fa;
    }
    
    .mark-info {
      flex: 1;
    }
    
    .mark-info h5 {
      margin: 0 0 8px 0;
      color: #333;
    }
    
    .mark-info p {
      margin: 4px 0;
      font-size: 14px;
    }
    
    .category {
      color: #007bff;
      font-weight: 500;
    }
    
    .description {
      color: #666;
    }
    
    .coordinates {
      color: #28a745;
      font-family: monospace;
    }
    
    .date {
      color: #6c757d;
      font-size: 12px;
    }
    
    .mark-actions {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-left: 15px;
    }
    
    .no-results {
      text-align: center;
      padding: 20px;
      color: #6c757d;
    }

    /* Mobile responsive styles */
    @media (max-width: 768px) {
      .search-container {
        padding: 15px;
        border-radius: 4px;
        margin-bottom: 15px;
      }
      
      .search-form {
        gap: 12px;
      }
      
      .form-input {
        padding: 10px 14px;
        font-size: 16px; /* Prevent zoom on iOS */
        min-height: 48px;
      }
      
      .search-actions {
        gap: 8px;
        flex-direction: column;
      }
      
      .btn {
        padding: 12px 20px;
        font-size: 16px;
        min-height: 48px;
        border-radius: 6px;
      }
      
      .btn-small {
        padding: 8px 12px;
        font-size: 14px;
        min-height: 44px;
      }
      
      .result-item {
        flex-direction: column;
        padding: 12px;
        gap: 10px;
      }
      
      .mark-actions {
        margin-left: 0;
        flex-direction: row;
        flex-wrap: wrap;
        gap: 8px;
      }
      
      .location-filter {
        padding: 12px;
      }
    }

    @media (max-width: 480px) {
      .search-container {
        padding: 12px;
        border-radius: 0;
        margin-bottom: 10px;
        box-shadow: none;
      }
      
      .search-form {
        gap: 10px;
      }
      
      .form-input {
        padding: 12px 16px;
        min-height: 52px;
      }
      
      .btn {
        padding: 14px 24px;
        min-height: 52px;
        border-radius: 8px;
      }
      
      .btn-small {
        padding: 10px 14px;
        min-height: 48px;
      }
      
      .result-item {
        padding: 10px;
        gap: 8px;
      }
      
      .mark-actions {
        gap: 6px;
      }
      
      .mark-info h5 {
        font-size: 16px;
      }
      
      .mark-info p {
        font-size: 13px;
      }
    }

    /* Landscape mobile orientation */
    @media (max-width: 768px) and (orientation: landscape) {
      .search-container {
        padding: 12px;
      }
      
      .search-form {
        gap: 8px;
      }
      
      .form-input {
        min-height: 44px;
      }
      
      .btn {
        min-height: 44px;
      }
    }
  `]
})
export class SearchComponent {
  searchFilters: SearchFilters = {
    locationArea: {
      center: { lat: 0, lng: 0 },
      radius: 10
    }
  };
  
  enableLocationFilter = false;
  searchResults = signal<LocationMark[]>([]);
  hasSearched = signal(false);

  constructor(private locationMarkService: LocationMarkService) {}

  performSearch(): void {
    const filters: SearchFilters = {
      title: this.searchFilters.title,
      category: this.searchFilters.category
    };
    
    if (this.enableLocationFilter && this.searchFilters.locationArea) {
      filters.locationArea = this.searchFilters.locationArea;
    }
    
    const results = this.locationMarkService.searchMarks(filters);
    this.searchResults.set(results);
    this.hasSearched.set(true);
  }

  clearSearch(): void {
    this.searchFilters = {
      locationArea: {
        center: { lat: 0, lng: 0 },
        radius: 10
      }
    };
    this.enableLocationFilter = false;
    this.searchResults.set([]);
    this.hasSearched.set(false);
  }

  useCurrentLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.searchFilters.locationArea!.center.lat = position.coords.latitude;
          this.searchFilters.locationArea!.center.lng = position.coords.longitude;
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please check your browser permissions.');
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  }

  viewOnMap(mark: LocationMark): void {
    // This would typically emit an event to the parent component
    // For now, we'll just show an alert with coordinates
    alert(`Viewing mark: ${mark.title}\nCoordinates: ${mark.latitude}, ${mark.longitude}`);
  }

  shareMark(mark: LocationMark): void {
    const shareData = {
      title: mark.title,
      text: `${mark.title} - ${mark.description}`,
      url: `https://www.google.com/maps?q=${mark.latitude},${mark.longitude}`
    };
    
    if (navigator.share) {
      navigator.share(shareData);
    } else {
      const shareText = `${mark.title}\n${mark.description}\nLocation: https://www.google.com/maps?q=${mark.latitude},${mark.longitude}`;
      navigator.clipboard.writeText(shareText).then(() => {
        alert('Mark details copied to clipboard!');
      });
    }
  }

  editMark(mark: LocationMark): void {
    const newTitle = prompt('Enter new title:', mark.title);
    if (newTitle === null) return;
    
    const newCategory = prompt('Enter new category:', mark.category);
    if (newCategory === null) return;
    
    const newDescription = prompt('Enter new description:', mark.description);
    if (newDescription === null) return;
    
    this.locationMarkService.updateMark(mark.id, {
      title: newTitle,
      category: newCategory,
      description: newDescription
    });
    
    this.performSearch(); // Refresh search results
  }

  deleteMark(mark: LocationMark): void {
    if (confirm(`Are you sure you want to delete "${mark.title}"?`)) {
      this.locationMarkService.deleteMark(mark.id);
      this.performSearch(); // Refresh search results
    }
  }
}
