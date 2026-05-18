import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";

// 1. Khởi tạo MCP Server và khai báo Năng lực (Capabilities)
const server = new Server({
    name: "my-internal-db-server",
    version: "1.0.0"
}, {
    capabilities: {
        tools: {} // Báo cho Client biết: "Tôi có hỗ trợ tính năng Tools nhé!"
    }
});

// Giả lập một Database nội bộ của công ty
const mockDatabase = {
    users: [
        { id: 1, name: "Alice", role: "Admin" },
        { id: 2, name: "Bob", role: "Developer" },
        { id: 3, name: "Charlie", role: "Designer" }
    ],
    products: [
        { id: 101, name: "MacBook Pro", price: 2500, stock: 10 },
        { id: 102, name: "Dell XPS 15", price: 1800, stock: 5 },
        { id: 103, name: "iPhone 15", price: 999, stock: 20 }
    ]
};

// 2. Lắng nghe Client hỏi: "Bạn có những công cụ nào?" (Auto-discovery)
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_users",
                description: "Lấy danh sách người dùng từ cơ sở dữ liệu nội bộ của công ty.",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            },
            {
                name: "get_user_by_id",
                description: "Tìm kiếm thông tin chi tiết của một nhân viên dựa trên ID.",
                inputSchema: {
                    type: "object",
                    properties: {
                        id: {
                            type: "number",
                            description: "ID của nhân viên (ví dụ: 1, 2, ...)"
                        }
                    },
                    required: ["id"]
                }
            },
            {
                name: "get_products",
                description: "Lấy danh sách các sản phẩm đang có trong kho.",
                inputSchema: {
                    type: "object",
                    properties: {},
                    required: []
                }
            },
            {
                name: "add_user",
                description: "Thêm một người dùng mới vào hệ thống.",
                inputSchema: {
                    type: "object",
                    properties: {
                        name: {
                            type: "string",
                            description: "Tên người dùng mới"
                        },
                        role: {
                            type: "string",
                            description: "Vai trò của người dùng (Admin, Developer, v.v.)"
                        }
                    },
                    required: ["name", "role"]
                }
            }
        ]
    };
});

// 3. Lắng nghe Client ra lệnh: "Hãy chạy công cụ này cho tôi!"
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    // Kiểm tra xem AI đang muốn gọi Tool nào
    if (request.params.name === "get_users") {
        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(mockDatabase.users, null, 2)
                }
            ]
        };
    }

    if (request.params.name === "get_user_by_id") {
        const id = Number(request.params.arguments?.id);
        const user = mockDatabase.users.find(u => u.id === id);

        if (!user) {
            return {
                content: [{ type: "text", text: `Không tìm thấy người dùng với ID: ${id}` }],
                isError: true
            };
        }

        return {
            content: [{ type: "text", text: JSON.stringify(user, null, 2) }]
        };
    }

    if (request.params.name === "get_products") {
        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(mockDatabase.products, null, 2)
                }
            ]
        };
    }

    if (request.params.name === "add_user") {
        const { name, role } = request.params.arguments as { name: string, role: string };
        const newUser = {
            id: mockDatabase.users.length + 1,
            name,
            role
        };
        mockDatabase.users.push(newUser);

        return {
            content: [
                {
                    type: "text",
                    text: `Đã thêm người dùng thành công: ${JSON.stringify(newUser, null, 2)}`
                }
            ]
        };
    }

    throw new Error(`Công cụ không tồn tại: ${request.params.name}`);
});

// 4. Mở cửa kết nối bằng luồng Standard I/O (stdio)
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    // Lưu ý: Khi dùng stdio, không dùng console.log() thông thường vì nó sẽ làm nhiễu luồng giao tiếp dữ liệu.
    console.error("MCP Server đã khởi chạy thành công!");
}

main().catch(console.error);
