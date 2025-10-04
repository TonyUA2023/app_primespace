// =====================================================
// FILE: src/services/timezone.ts
// =====================================================

import moment from 'moment-timezone';

// Zona horaria de Seattle (Pacific Time)
const SEATTLE_TIMEZONE = 'America/Los_Angeles';

export class TimezoneService {
  private static readonly TIMEZONE = SEATTLE_TIMEZONE;

  /**
   * Obtener la fecha y hora actual en zona horaria de Seattle
   */
  static getCurrentSeattleTime(): moment.Moment {
    return moment().tz(this.TIMEZONE);
  }

  /**
   * Convertir cualquier fecha a zona horaria de Seattle
   */
  static toSeattleTime(date: string | Date | moment.Moment): moment.Moment {
    return moment(date).tz(this.TIMEZONE);
  }

  /**
   * Formatear fecha para mostrar en la app (zona horaria Seattle)
   */
  static formatDate(date: string | Date | moment.Moment): string {
    const seattleDate = this.toSeattleTime(date);
    const today = this.getCurrentSeattleTime();
    const tomorrow = this.getCurrentSeattleTime().add(1, 'day');
    
    if (seattleDate.isSame(today, 'day')) {
      return 'Today';
    } else if (seattleDate.isSame(tomorrow, 'day')) {
      return 'Tomorrow';
    } else {
      return seattleDate.format('ddd, MMM D');
    }
  }

  /**
   * Formatear hora para mostrar en la app (zona horaria Seattle)
   */
  static formatTime(date: string | Date | moment.Moment): string {
    return this.toSeattleTime(date).format('h:mm A');
  }

  /**
   * Formatear fecha completa con hora (zona horaria Seattle)
   */
  static formatDateTime(date: string | Date | moment.Moment): string {
    const seattleDate = this.toSeattleTime(date);
    return `${this.formatDate(date)} at ${seattleDate.format('h:mm A')}`;
  }

  /**
   * Obtener fecha en formato API (YYYY-MM-DD) en zona horaria Seattle
   */
  static toApiDateFormat(date: string | Date | moment.Moment): string {
    return this.toSeattleTime(date).format('YYYY-MM-DD');
  }

  /**
   * Obtener hora en formato API (HH:mm:ss) en zona horaria Seattle
   */
  static toApiTimeFormat(date: string | Date | moment.Moment): string {
    return this.toSeattleTime(date).format('HH:mm:ss');
  }

  /**
   * Crear fecha y hora desde fecha y hora separadas (en zona horaria Seattle)
   */
  static createDateTime(date: string, time: string): moment.Moment {
    // Combinar fecha y hora y especificar zona horaria de Seattle
    return moment.tz(`${date} ${time}`, 'YYYY-MM-DD HH:mm:ss', this.TIMEZONE);
  }

  /**
   * Verificar si una fecha es hoy (en zona horaria Seattle)
   */
  static isToday(date: string | Date | moment.Moment): boolean {
    const seattleDate = this.toSeattleTime(date);
    const today = this.getCurrentSeattleTime();
    return seattleDate.isSame(today, 'day');
  }

  /**
   * Verificar si una fecha es mañana (en zona horaria Seattle)
   */
  static isTomorrow(date: string | Date | moment.Moment): boolean {
    const seattleDate = this.toSeattleTime(date);
    const tomorrow = this.getCurrentSeattleTime().add(1, 'day');
    return seattleDate.isSame(tomorrow, 'day');
  }

  /**
   * Obtener la diferencia en horas hasta una fecha (zona horaria Seattle)
   */
  static getHoursUntil(date: string | Date | moment.Moment): number {
    const seattleDate = this.toSeattleTime(date);
    const now = this.getCurrentSeattleTime();
    return seattleDate.diff(now, 'hours');
  }

  /**
   * Obtener la diferencia en minutos hasta una fecha (zona horaria Seattle)
   */
  static getMinutesUntil(date: string | Date | moment.Moment): number {
    const seattleDate = this.toSeattleTime(date);
    const now = this.getCurrentSeattleTime();
    return seattleDate.diff(now, 'minutes');
  }

  /**
   * Verificar si una cita es próxima (dentro de las próximas 2 horas)
   */
  static isAppointmentUpcoming(appointmentDate: string, appointmentTime: string): boolean {
    const appointmentDateTime = this.createDateTime(appointmentDate, appointmentTime);
    const minutesUntil = this.getMinutesUntil(appointmentDateTime);
    return minutesUntil > 0 && minutesUntil <= 120; // Próximas 2 horas
  }

  /**
   * Obtener horarios sugeridos para un día específico (zona horaria Seattle)
   */
  static getSuggestedTimeSlots(date: string): string[] {
    // Horarios típicos de servicio de limpieza (8 AM - 6 PM)
    const baseDate = moment.tz(date, 'YYYY-MM-DD', this.TIMEZONE);
    const slots: string[] = [];
    
    // Generar slots cada 30 minutos
    for (let hour = 8; hour < 18; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeSlot = baseDate.clone().hour(hour).minute(minute);
        slots.push(timeSlot.format('HH:mm:ss'));
      }
    }
    
    return slots;
  }

  /**
   * Validar que una fecha/hora sea válida y en el futuro (zona horaria Seattle)
   */
  static validateAppointmentDateTime(date: string, time: string): {
    isValid: boolean;
    error?: string;
  } {
    try {
      const appointmentDateTime = this.createDateTime(date, time);
      const now = this.getCurrentSeattleTime();
      
      if (!appointmentDateTime.isValid()) {
        return { isValid: false, error: 'Invalid date or time format' };
      }
      
      if (appointmentDateTime.isBefore(now)) {
        return { isValid: false, error: 'Appointment must be scheduled for future time' };
      }
      
      // Verificar horarios de negocio (8 AM - 6 PM)
      const hour = appointmentDateTime.hour();
      if (hour < 8 || hour >= 18) {
        return { isValid: false, error: 'Appointments must be between 8 AM and 6 PM' };
      }
      
      return { isValid: true };
    } catch (error) {
      return { isValid: false, error: 'Invalid date or time' };
    }
  }

  /**
   * Obtener información de zona horaria
   */
  static getTimezoneInfo(): {
    timezone: string;
    currentTime: string;
    offset: string;
    isDST: boolean;
  } {
    const now = this.getCurrentSeattleTime();
    return {
      timezone: this.TIMEZONE,
      currentTime: now.format('YYYY-MM-DD HH:mm:ss'),
      offset: now.format('Z'),
      isDST: now.isDST(),
    };
  }

  /**
   * Programar recordatorio (1 hora antes de la cita)
   */
  static getReminderTime(appointmentDate: string, appointmentTime: string): Date {
    const appointmentDateTime = this.createDateTime(appointmentDate, appointmentTime);
    const reminderTime = appointmentDateTime.subtract(1, 'hour');
    return reminderTime.toDate();
  }
}

// Exportar funciones de conveniencia
export const {
  getCurrentSeattleTime,
  toSeattleTime,
  formatDate,
  formatTime,
  formatDateTime,
  toApiDateFormat,
  toApiTimeFormat,
  createDateTime,
  isToday,
  isTomorrow,
  getHoursUntil,
  getMinutesUntil,
  isAppointmentUpcoming,
  getSuggestedTimeSlots,
  validateAppointmentDateTime,
  getTimezoneInfo,
  getReminderTime,
} = TimezoneService;