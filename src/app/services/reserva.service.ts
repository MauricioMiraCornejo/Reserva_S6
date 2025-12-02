import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, from } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { Storage } from '@ionic/storage-angular';
import { AlertController } from '@ionic/angular';

@Injectable({
  providedIn: 'root'
})
export class ReservaService {
  private apiUrl = 'https://jsonplaceholder.typicode.com/posts';
  private cacheKey = 'reservas_cache';
  private ultimaActualizacionKey = 'ultima_actualizacion_reservas';

  constructor(
    private http: HttpClient,
    private storage: Storage,
    private alertController: AlertController
  ) {
    this.inicializarStorage();
  }

  private async inicializarStorage() {
    await this.storage.create();
  }

  obtenerReservas(): Observable<any[]> {
    // Primero intentar obtener de la API
    return this.http.get<any[]>(this.apiUrl).pipe(
      tap(async (reservasApi) => {
        // Guardar en cache
        const reservasFormateadas = reservasApi.map(item => ({
          id: item.id,
          titulo: item.title,
          contenido: item.body,
          usuarioId: item.userId,
          tipo: 'ejemplo_api',
          fechaCreacion: new Date().toISOString()
        }));
        
        await this.guardarReservasCache(reservasFormateadas);
        await this.storage.set(this.ultimaActualizacionKey, new Date().toISOString());
      }),
      catchError(async (error) => {
        console.log('Error al conectar con API, usando datos cacheados');
        
        // Mostrar alerta de conexión
        await this.mostrarAlertaSinConexion();
        
        // Obtener datos del cache
        const reservasCache = await this.obtenerReservasCache();
        return reservasCache;
      })
    );
  }

  private async guardarReservasCache(reservas: any[]): Promise<void> {
    await this.storage.set(this.cacheKey, reservas);
  }

  private async obtenerReservasCache(): Promise<any[]> {
    const reservas = await this.storage.get(this.cacheKey);
    return reservas || [];
  }

  private async mostrarAlertaSinConexion() {
    const alert = await this.alertController.create({
      header: 'Sin conexión',
      message: 'No se pudo conectar con el servidor. Mostrando datos almacenados localmente.',
      buttons: ['Entendido']
    });
    
    await alert.present();
  }

  async crearReservaLocal(reserva: any): Promise<boolean> {
    try {
      const usuarioActual = await this.storage.get('usuarioActual');
      if (!usuarioActual) return false;

      const nuevaReserva = {
        ...reserva,
        id: Date.now(),
        usuarioId: usuarioActual.id,
        usuarioNombre: usuarioActual.nombre,
        fechaCreacion: new Date().toISOString(),
        sincronizado: false // Marcar para sincronización posterior
      };

      const reservasActuales = await this.obtenerReservasCache();
      reservasActuales.push(nuevaReserva);
      
      await this.guardarReservasCache(reservasActuales);
      
      // Guardar también en localStorage para compatibilidad
      this.guardarEnLocalStorage(nuevaReserva);
      
      return true;
      
    } catch (error) {
      console.error('Error al crear reserva:', error);
      return false;
    }
  }

  private guardarEnLocalStorage(reserva: any) {
    const reservasLS = JSON.parse(localStorage.getItem('reservas') || '[]');
    reservasLS.push(reserva);
    localStorage.setItem('reservas', JSON.stringify(reservasLS));
  }

  async obtenerReservasUsuario(): Promise<any[]> {
    const usuarioActual = await this.storage.get('usuarioActual');
    if (!usuarioActual) return [];

    const todasReservas = await this.obtenerReservasCache();
    return todasReservas.filter((reserva: any) => 
      reserva.usuarioId === usuarioActual.id
    );
  }

  async eliminarReserva(id: number): Promise<boolean> {
    try {
      const todasReservas = await this.obtenerReservasCache();
      const reservasFiltradas = todasReservas.filter((reserva: any) => reserva.id !== id);
      
      await this.guardarReservasCache(reservasFiltradas);
      
      // Actualizar localStorage también
      this.actualizarLocalStorage(id);
      
      return true;
      
    } catch (error) {
      console.error('Error al eliminar reserva:', error);
      return false;
    }
  }

  private actualizarLocalStorage(id: number) {
    const reservasLS = JSON.parse(localStorage.getItem('reservas') || '[]');
    const reservasFiltradas = reservasLS.filter((reserva: any) => reserva.id !== id);
    localStorage.setItem('reservas', JSON.stringify(reservasFiltradas));
  }

  async sincronizarReservasPendientes(): Promise<void> {
    try {
      const todasReservas = await this.obtenerReservasCache();
      const reservasPendientes = todasReservas.filter((r: any) => !r.sincronizado);
      
      if (reservasPendientes.length > 0) {
        // Aquí iría la lógica para enviar al servidor real
        console.log('Sincronizando reservas pendientes:', reservasPendientes.length);
        
        // Marcar como sincronizadas después del envío exitoso
        for (const reserva of reservasPendientes) {
          reserva.sincronizado = true;
        }
        
        await this.guardarReservasCache(todasReservas);
      }
    } catch (error) {
      console.error('Error en sincronización:', error);
    }
  }
}