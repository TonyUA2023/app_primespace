// =====================================================
// FILE: src/utils/formatters.ts
// Crea este archivo nuevo con funciones helper para formatear valores de forma segura
// =====================================================

/**
 * Convierte cualquier valor a número de forma segura
 * @param value - Puede ser string, number, o undefined
 * @returns número válido o 0 si no se puede convertir
 */
export const toSafeNumber = (value: any): number => {
  if (typeof value === 'number' && !isNaN(value)) {
    return value;
  }
  
  if (typeof value === 'string') {
    // Remover caracteres no numéricos excepto punto decimal y signo negativo
    const cleanValue = value.replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleanValue);
    return isNaN(parsed) ? 0 : parsed;
  }
  
  return 0;
};

/**
 * Formatea un valor monetario de forma segura
 * @param value - Puede ser string, number, o undefined
 * @param decimals - Número de decimales (default: 2)
 * @returns string formateado con símbolo de dólar
 */
export const formatCurrency = (value: any, decimals: number = 2): string => {
  const safeNumber = toSafeNumber(value);
  return `$${safeNumber.toFixed(decimals)}`;
};

/**
 * Formatea revenue con manejo seguro de tipos
 * @param value - Puede ser string, number, o undefined
 * @returns string formateado sin decimales
 */
export const formatRevenue = (value: any): string => {
  const safeNumber = toSafeNumber(value);
  return safeNumber.toFixed(0);
};

/**
 * Calcula el total de revenue de una lista de appointments
 * @param appointments - Array de appointments
 * @returns número total de revenue
 */
export const calculateTotalRevenue = (appointments: any[]): number => {
  if (!Array.isArray(appointments)) return 0;
  
  return appointments.reduce((sum, apt) => {
    // Buscar el monto en diferentes ubicaciones posibles
    let amount = 0;
    
    if (apt?.pricing?.total_amount !== undefined) {
      amount = apt.pricing.total_amount;
    } else if (apt?.total_amount !== undefined) {
      amount = apt.total_amount;
    } else if (apt?.pricing?.formatted_total) {
      amount = apt.pricing.formatted_total;
    }
    
    return sum + toSafeNumber(amount);
  }, 0);
};

/**
 * Procesa estadísticas del dashboard para asegurar que todos los valores sean números
 * @param stats - Objeto de estadísticas del backend
 * @returns Objeto con todos los valores numéricos garantizados
 */
export const processDashboardStats = (stats: any): any => {
  if (!stats) return null;
  
  const processed = { ...stats };
  
  // Procesar stats.today
  if (processed.today) {
    processed.today = {
      ...processed.today,
      revenue: toSafeNumber(processed.today.revenue),
      total_appointments: toSafeNumber(processed.today.total_appointments),
      completed: toSafeNumber(processed.today.completed),
      pending: toSafeNumber(processed.today.pending),
      confirmed: toSafeNumber(processed.today.confirmed),
      completion_rate: toSafeNumber(processed.today.completion_rate),
    };
  }
  
  // Procesar stats.week
  if (processed.week) {
    processed.week = {
      ...processed.week,
      revenue: toSafeNumber(processed.week.revenue),
      total_appointments: toSafeNumber(processed.week.total_appointments),
      avg_appointment_value: toSafeNumber(processed.week.avg_appointment_value),
    };
  }
  
  // Procesar stats.month
  if (processed.month) {
    processed.month = {
      ...processed.month,
      revenue: toSafeNumber(processed.month.revenue),
      total_appointments: toSafeNumber(processed.month.total_appointments),
      new_customers: toSafeNumber(processed.month.new_customers),
    };
  }
  
  return processed;
};

// =====================================================
// EJEMPLO DE USO EN TUS COMPONENTES:
// =====================================================

/*
// En tu componente de Dashboard o Home:

import { formatCurrency, formatRevenue, processDashboardStats } from '@/src/utils/formatters';

// Cuando recibas las estadísticas del backend:
const processedStats = processDashboardStats(rawStats);

// Ahora puedes usar de forma segura:
<Text>${formatRevenue(processedStats.today.revenue)}</Text>
// O
<Text>{formatCurrency(processedStats.today.revenue, 0)}</Text>

// En lugar de:
<Text>${stats.today.revenue.toFixed(0)}</Text> // ESTO CAUSA ERROR

*/