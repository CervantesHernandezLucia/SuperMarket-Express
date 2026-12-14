package com.supermarket.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.supermarket.exception.ResourceNotFoundException;
import com.supermarket.model.DetalleVenta;
import com.supermarket.model.Producto;
import com.supermarket.model.Venta;
import com.supermarket.repository.ProductoRepository;
import com.supermarket.repository.VentaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class PdfService {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss");
    private final VentaRepository ventaRepository;
    private final ProductoRepository productoRepository;

    public PdfService(VentaRepository ventaRepository, ProductoRepository productoRepository) {
        this.ventaRepository = ventaRepository;
        this.productoRepository = productoRepository;
    }

    @Transactional(readOnly = true)
    public byte[] generarTicketVenta(Integer idVenta) {
        Venta venta = ventaRepository.findById(idVenta)
                .orElseThrow(() -> new ResourceNotFoundException("Venta no encontrada con ID: " + idVenta));

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.LETTER, 40, 40, 40, 40);
        PdfWriter.getInstance(doc, out);
        doc.open();

        Font titulo = new Font(Font.HELVETICA, 16, Font.BOLD, new Color(22, 101, 52));
        Font negrita = new Font(Font.HELVETICA, 10, Font.BOLD);
        Font normal = new Font(Font.HELVETICA, 10, Font.NORMAL);

        doc.add(new Paragraph("SUPERMARKET EXPRESS", titulo));
        doc.add(new Paragraph("Comprobante de Venta - Folio: " + venta.getFolio(), negrita));
        doc.add(new Paragraph("Fecha: " + venta.getFechaRegistro().format(FMT), normal));
        doc.add(new Paragraph("Cliente: " + venta.getCliente().getNombreCompleto(), normal));
        doc.add(new Paragraph("Metodo de pago: " + venta.getMetodoPago(), normal));
        doc.add(Chunk.NEWLINE);

        PdfPTable tabla = new PdfPTable(new float[]{4f, 1f, 1.5f, 1.5f});
        tabla.setWidthPercentage(100);
        for (String h : List.of("Producto", "Cant.", "P. Unitario", "Importe")) {
            PdfPCell cell = new PdfPCell(new Phrase(h, negrita));
            cell.setBackgroundColor(new Color(240, 244, 241));
            cell.setPadding(6);
            tabla.addCell(cell);
        }

        for (DetalleVenta d : venta.getDetalles()) {
            tabla.addCell(new Phrase(d.getProducto().getNombre(), normal));
            tabla.addCell(new Phrase(String.valueOf(d.getCantidad()), normal));
            tabla.addCell(new Phrase("$" + d.getPrecioUnitario(), normal));
            tabla.addCell(new Phrase("$" + d.getImporte(), normal));
        }
        doc.add(tabla);
        doc.add(Chunk.NEWLINE);

        Paragraph totales = new Paragraph(
                "Subtotal: $" + venta.getSubtotal() + "\n"
                        + "IVA (16%): $" + venta.getIva() + "\n"
                        + "TOTAL: $" + venta.getTotal() + " MXN",
                negrita
        );
        totales.setAlignment(Element.ALIGN_RIGHT);
        doc.add(totales);

        doc.close();
        return out.toByteArray();
    }

    @Transactional(readOnly = true)
    public byte[] generarReporteInventario() {
        List<Producto> productos = productoRepository.findAll();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.LETTER, 36, 36, 40, 40);
        PdfWriter.getInstance(doc, out);
        doc.open();

        Font titulo = new Font(Font.HELVETICA, 15, Font.BOLD, new Color(22, 101, 52));
        Font negrita = new Font(Font.HELVETICA, 9, Font.BOLD);
        Font normal = new Font(Font.HELVETICA, 9, Font.NORMAL);

        doc.add(new Paragraph("SUPERMARKET EXPRESS - REPORTE DE INVENTARIO", titulo));
        doc.add(new Paragraph("Total de productos registrados: " + productos.size(), normal));
        doc.add(Chunk.NEWLINE);

        PdfPTable tabla = new PdfPTable(new float[]{2f, 3.5f, 2f, 1.3f, 1f});
        tabla.setWidthPercentage(100);
        for (String h : List.of("Codigo", "Producto", "Categoria", "Precio", "Stock")) {
            PdfPCell cell = new PdfPCell(new Phrase(h, negrita));
            cell.setBackgroundColor(new Color(240, 244, 241));
            cell.setPadding(5);
            tabla.addCell(cell);
        }

        for (Producto p : productos) {
            tabla.addCell(new Phrase(p.getCodigoBarras(), normal));
            tabla.addCell(new Phrase(p.getNombre(), normal));
            tabla.addCell(new Phrase(p.getCategoria().getNombre(), normal));
            tabla.addCell(new Phrase("$" + p.getPrecioUnitario(), normal));
            tabla.addCell(new Phrase(String.valueOf(p.getStockActual()), normal));
        }
        doc.add(tabla);

        doc.close();
        return out.toByteArray();
    }
}
