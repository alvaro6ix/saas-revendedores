<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class SecurityMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        // 1. Obtener todos los datos de la petición (Ventas, Clientes, Revendedores)
        $input = $request->all();

        // 2. Limpiar cada campo de texto para evitar Inyección de Scripts (XSS)
        array_walk_recursive($input, function (&$item) {
            if (is_string($item)) {
                // Elimina etiquetas HTML y convierte caracteres especiales
                $item = strip_tags($item);
                $item = htmlspecialchars($item, ENT_QUOTES, 'UTF-8');
            }
        });

        // 3. Reemplazar los datos originales con los datos desinfectados
        $request->merge($input);

        $response = $next($request);

        // 4. Agregar Cabeceras de Seguridad Extremas a la respuesta
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY'); // Evita que tu sistema sea puesto en un iframe
        $response->headers->set('X-XSS-Protection', '1; mode=block');
        $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        $response->headers->set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';");

        return $response;
    }
}