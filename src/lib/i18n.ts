export type Lang = "en" | "vi";
const vi: Record<string, string> = {
  Useful: "Hữu ích", "Not useful": "Không hữu ích",
  "Supplier owes": "Nhà cung cấp còn nợ", Pending: "Chờ duyệt", "Management is read-only": "Ban điều hành chỉ được xem", "Allowed roles": "Vai trò được phép",
  "Ask Data": "Hỏi dữ liệu", Ask: "Hỏi", Question: "Câu hỏi", "AI audit log": "Nhật ký AI", "AI Document Reader": "AI đọc chứng từ",
  "Upload B/L or Packing List": "Tải lên vận đơn hoặc phiếu đóng gói", "AI proposal": "Đề xuất AI", "AI proposal — review before use": "Đề xuất AI — kiểm tra trước khi dùng",
  "AI proposal applied": "Đã áp dụng đề xuất AI", Type: "Loại", "Doc no.": "Số CT", Vessel: "Tàu", Container: "Container", Quantity: "Khối lượng",
  "Qty mismatch": "Lệch khối lượng", "invoicing will be blocked": "sẽ chặn xuất hóa đơn", "Qty matches lot total": "Khớp tổng lô",
  "Save edits & approve": "Lưu sửa & duyệt", Reject: "Từ chối", Time: "Thời gian", Feature: "Tính năng", Decision: "Quyết định", Details: "Chi tiết",
  Dashboard: "Tổng quan", Deals: "Hợp đồng", "Deal Workspace": "Không gian giao dịch", Suppliers: "Nhà cung cấp",
  "QC Inspection": "Kiểm định chất lượng", Logistics: "Logistics", Credit: "Tín dụng", Role: "Vai trò",
  "Volume (MT)": "Sản lượng (tấn)", "Margin %": "Biên lợi nhuận %", "OTIF %": "OTIF %", "Credit utilization": "Sử dụng hạn mức",
  Overdue: "Quá hạn", Alerts: "Cảnh báo", "Active deals": "Hợp đồng đang chạy", Buyer: "Người mua", Commodity: "Mặt hàng",
  Qty: "Khối lượng", Price: "Giá", Status: "Trạng thái", Delivery: "Giao hàng", Value: "Giá trị", Supplier: "Nhà cung cấp",
  "Sales contract": "Hợp đồng bán", "Purchase contracts": "Hợp đồng mua", Lots: "Lô hàng", "Shipments & docs": "Lô vận chuyển & chứng từ",
  Finance: "Tài chính", Activity: "Nhật ký", Advance: "Chuyển sang", Score: "Điểm", "Credit limit": "Hạn mức", Used: "Đã dùng",
  Available: "Còn lại", Province: "Tỉnh", Grade: "Hạng", Moisture: "Độ ẩm", Defects: "Tỷ lệ lỗi", "Foreign matter": "Tạp chất",
  Notes: "Ghi chú", "Start inspection": "Bắt đầu kiểm định", "Record result": "Ghi kết quả", Result: "Kết quả", Warehouse: "Kho",
  "Approval queue": "Hàng chờ duyệt", Aging: "Tuổi nợ", "New advance": "Tạo tạm ứng", Amount: "Số tiền", "Due date": "Hạn trả",
  Approve: "Duyệt", Disburse: "Giải ngân", Recover: "Thu hồi", "Mark overdue": "Đánh dấu quá hạn", Request: "Đề nghị",
  Documents: "Chứng từ", "Add lot": "Thêm lô", Invoice: "Xuất hóa đơn", Invoiced: "Đã xuất HĐ", "B/L qty": "KL vận đơn",
  "Lot total": "Tổng lô", Variance: "Chênh lệch", "Supplier payments": "Thanh toán NCC", "Lot value": "Giá trị lô",
  Advances: "Tạm ứng", Claims: "Khiếu nại", Payable: "Phải trả", Revenue: "Doanh thu", Cost: "Giá vốn", Margin: "Lợi nhuận",
  Purpose: "Mục đích", Deal: "Hợp đồng", Open: "Mở", "Not permitted for this role": "Vai trò này không có quyền",
  Draft: "Nháp", Contracted: "Đã ký", Sourcing: "Thu mua", "In execution": "Đang thực hiện", Delivered: "Đã giao", Settled: "Đã quyết toán",
  Ready: "Sẵn sàng", Inspecting: "Đang kiểm", Passed: "Đạt", Downgraded: "Hạ cấp", Failed: "Không đạt", Shipped: "Đã xuất",
  Requested: "Đã đề nghị", Approved: "Đã duyệt", Disbursed: "Đã giải ngân", Recovered: "Đã thu hồi",
  Booking: "Đặt chỗ", Stuffing: "Đóng hàng", "In transit": "Đang vận chuyển", Arrived: "Đã đến",
  Sales: "Kinh doanh", Ops: "Vận hành", QC: "QC", Management: "Ban điều hành",
  current: "Trong hạn", "Select a lot": "Chọn một lô", "No alerts": "Không có cảnh báo", Shipment: "Lô vận chuyển",
};
export function translate(lang: Lang, key: string) {
  return lang === "vi" ? vi[key] ?? key : key;
}
