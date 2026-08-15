import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class BackendApiService {
  constructor(private http: HttpClient) {}

  /**
   * Save the provided payload to backend for a given slot
   * For now, POST to /saves with slot in body. Returns server response observable.
   */
  saveSave(slot: number, payload: any): Observable<any> {
    if (!environment.apiBaseUrl) {
      return of(null);
    }
    const url = `${environment.apiBaseUrl}/users/guest/saves`;
    const body = { slot, payload };
    return this.http.post(url, body);
  }

  /**
   * Get save for a slot from backend
   */
  getSave(slot: number): Observable<any> {
    if (!environment.apiBaseUrl) {
      return of(null);
    }
    const url = `${environment.apiBaseUrl}/users/guest/saves/${slot}`;
    return this.http.get(url);
  }
}

