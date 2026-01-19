<?php

namespace App\Http\Controllers;

use App\Models\CatalogItem;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    // Obtener lista para el autocompletado
    public function index()
    {
        return CatalogItem::orderBy('name')->get();
    }

    // Guardar nuevo item en el catálogo global (Solo Admin)
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|unique:catalog_items,name',
            'logo_url' => 'required|url'
        ]);

        return CatalogItem::create($request->all());
    }
}