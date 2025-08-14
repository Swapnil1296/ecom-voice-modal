import React from "react";
import { jsPDF } from "jspdf";

export default function Receipt({
    orderNumber = "#LKH123456789",
    customerName = "John Doe",
    addressLine1 = "123, MG Road",
    addressLine2 = "Pune, Maharashtra - 411001",
    country = "India",
    phone = "+91 9876543210",
    items = [],
}) {
    const generatePDF = () => {
        const doc = new jsPDF();

        // Lekhjokha Logo & Website
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.text("Lekhjokha", 15, 20);
        doc.setFontSize(10);
        doc.text("www.lekhjokha.in", 15, 25);

        // Order Number
        doc.setFontSize(12);
        doc.setFont("helvetica", "normal");
        doc.text(`Order Number: ${orderNumber}`, 140, 20);

        // Divider
        doc.setDrawColor(0);
        doc.line(10, 30, 200, 30);

        // Address Section
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Shipping Address", 10, 40);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text(customerName, 10, 45);
        doc.text(addressLine1, 10, 50);
        doc.text(addressLine2, 10, 55);
        doc.text(country, 10, 60);
        doc.text(`Phone: ${phone}`, 10, 65);

        // Divider
        doc.line(10, 70, 200, 70);

        // Order Details Table Header
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("Item", 10, 78);
        doc.text("Qty", 140, 78);
        doc.text("Price", 170, 78);
        doc.line(10, 80, 200, 80);

        // Order Items
        let y = 88;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        items.forEach((item) => {
            doc.text(item.name, 10, y);
            doc.text(String(item.qty), 145, y);
            doc.text(`₹${item.price.toLocaleString()}`, 170, y);
            y += 6;
        });

        // Divider before totals
        doc.line(10, y + 4, 200, y + 4);

        // Total Section
        // Total Section
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        y += 12;
        const total = items.reduce((sum, item) => sum + (item.price || 0), 0);
        doc.text("Order Total:", 140, y);
        doc.text(`₹${total.toLocaleString()}`, 200, y, { align: "right" });


        // Footer
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Thank you for shopping with Lekhjokha!", 10, y + 20);
        doc.text("For returns, visit: www.lekhjokha.in/returns", 10, y + 26);

        // Save PDF
        doc.save("lekhjokha_receipt.pdf");
    };

    return (
        <div className="p-4">
            <button
                onClick={generatePDF}
                className="bg-yellow-400 px-4 py-2 rounded font-bold hover:bg-yellow-500"
            >
                Download Receipt
            </button>
        </div>
    );
}
