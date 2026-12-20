/* Configuración de AR Auditor para Microsoft 365.
   Sistemas: rellena estos dos valores con los del registro de la app en Microsoft Entra ID
   (ver README, apartado "Conectar con Microsoft 365"). Mientras estén vacíos, la app funciona
   sin conexión a Microsoft: guarda en el móvil y descarga los PDF, pero no envía correos. */
window.AR_CONFIG = {
  clientId: '',            // Id. de aplicación (cliente), p. ej. 1a2b3c4d-....
  tenantId: '',            // Id. de directorio (inquilino) de Air Rail
  redirectPath: 'redirect.html'
};
