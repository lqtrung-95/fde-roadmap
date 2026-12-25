# Chặng 5

## 0 | Docker từ đầu
Image là hộp cơm đã đóng. Container là hộp cơm đang được mở ra ăn. Một image mở được nhiều container.
```dockerfile file=Dockerfile
FROM python:3.13-slim AS build
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev

FROM python:3.13-slim
WORKDIR /app
RUN useradd --create-home app && mkdir /app/uploads && chown app /app/uploads
COPY --from=build /app/.venv /app/.venv
COPY kyb ./kyb
COPY migrations ./migrations
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER app
EXPOSE 8000
CMD ["uvicorn", "kyb.main:app", "--host", "0.0.0.0", "--port", "8000"]
```
Đọc từng ý:
- **Hai tầng.** Tầng đầu có công cụ cài đặt, tầng sau chỉ lấy kết quả. Image nhỏ hơn, ít thứ để bị tấn công hơn.
- **Chép file khai báo thư viện trước.** Sửa code thì không phải cài lại thư viện.
- **`USER app`.** Không chạy bằng root.
- **`--host 0.0.0.0`.** Nếu để `127.0.0.1`, server chỉ nghe bên trong container và bạn gọi mãi không được. Đây là lỗi hay gặp nhất.

Khi chạy thật, hãy ghim phiên bản uv cụ thể thay cho `latest`.
```text file=.dockerignore
.venv
.git
.env
uploads
__pycache__
```

### Chạy cùng database
```yaml file=compose.yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: dev
      POSTGRES_DB: kyb
    volumes:
      - db:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 2s
      retries: 15
  migrate:
    build: .
    command: ["python", "-m", "kyb.migrate"]
    environment: &env
      DATABASE_URL: postgresql://postgres:dev@db:5432/kyb
      JWT_SECRET: chi-dung-o-may-ca-nhan-0123456789abc
    depends_on:
      db:
        condition: service_healthy
  api:
    build: .
    environment: *env
    ports:
      - "8000:8000"
    depends_on:
      migrate:
        condition: service_completed_successfully
volumes:
  db:
```
Trong mạng của compose, database có tên là `db`, không phải `localhost`. Bên trong container `api`, `localhost` là chính nó.
```bash
docker compose up --build
curl localhost:8000/health
docker compose logs -f api
docker compose exec db psql -U postgres kyb
```

**Tự thử:** đổi một dòng code rồi build lại, xem dòng nào ghi `CACHED`. Sau đó đổi thứ tự hai lệnh `COPY` và so thời gian.

## 1 | Đưa lên AWS mà không cháy ví
### Việc đầu tiên: chặn hoá đơn
Vào Billing, tạo budget 10 USD, cảnh báo qua email ở 50% và 100%. Cảnh báo **không tự tắt** dịch vụ, nên học xong nhớ xoá.

### Bốn mảnh ghép
| Mảnh | Vai trò | Ví von |
|---|---|---|
| ECR | nơi cất image | kho hàng |
| ECS trên Fargate | nơi chạy container | bếp thuê theo giờ |
| RDS | Postgres được quản lý | tủ lạnh có người bảo trì |
| Secrets Manager | nơi cất mật khẩu | két sắt |

### Đẩy image
```bash
export REGION=ap-southeast-1
export ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
export REPO=$ACCOUNT.dkr.ecr.$REGION.amazonaws.com/kyb
aws ecr create-repository --repository-name kyb --region $REGION
aws ecr get-login-password --region $REGION \
  | docker login --username AWS --password-stdin $ACCOUNT.dkr.ecr.$REGION.amazonaws.com
export TAG=$(git rev-parse --short HEAD)
docker build --platform linux/amd64 -t $REPO:$TAG .
docker push $REPO:$TAG
```
Máy Mac chip M mà quên `--platform linux/amd64` thì container không chạy trên cấu hình mặc định và báo `exec format error`.

Gắn nhãn bằng mã commit, không dùng `latest`. Nhờ vậy lúc nào cũng biết đang chạy bản nào và quay lui được.

### Chạy bằng ECS Express Mode
Chế độ này tự tạo load balancer, HTTPS và tự co giãn. Nó cần hai vai trò IAM: một để kéo image và ghi log, một để tạo hạ tầng. Trang [hướng dẫn của AWS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/express-service-getting-started.html) có lệnh tạo sẵn.
```bash
aws ecs create-express-gateway-service \
  --service-name kyb \
  --primary-container "{\"image\":\"$REPO:$TAG\",\"containerPort\":8000}" \
  --execution-role-arn arn:aws:iam::$ACCOUNT:role/ecsTaskExecutionRole \
  --infrastructure-role-arn arn:aws:iam::$ACCOUNT:role/ecsInfrastructureRoleForExpressServices \
  --health-check-path /health
```
Lệnh mẫu này chỉ dựng được phần web. Bạn còn phải khai báo `DATABASE_URL` và `JWT_SECRET` lấy từ Secrets Manager, và chạy migration một lần. Lần đầu nên làm trên giao diện web của AWS để nhìn thấy từng mảnh.

### Database
Tạo RDS PostgreSQL loại nhỏ nhất, **không** bật truy cập công khai. Security group của database chỉ cho phép cổng 5432 từ security group của ứng dụng. Hình dung: cửa bếp chỉ mở cho người mặc đồng phục.

### Ứng dụng không lên thì tìm ở đâu?
1. Task dừng ngay: xem log, thường thiếu biến môi trường.
2. Health check đỏ: sai cổng, hoặc `/health` đòi đăng nhập.
3. Treo rồi hết giờ khi gọi database: security group chặn.
4. `AccessDenied`: vai trò IAM thiếu quyền, đọc đúng tên quyền trong thông báo.

**Chú ý:** file trong container mất khi container bị thay. Tài liệu khách tải lên phải để ở S3.

**Tự thử:** gọi `/health` qua URL công khai, sau đó xoá hết tài nguyên và kiểm lại Billing hôm sau. Biết dọn cũng là kỹ năng.

## 2 | Tự động triển khai và quay lui
Mỗi lần push vào `main`: test xanh thì build, đẩy image, cập nhật dịch vụ.
```yaml file=.github/workflows/deploy.yml
name: deploy
on:
  push:
    branches: [main]
permissions:
  id-token: write
  contents: read
concurrency: deploy
jobs:
  deploy:
    runs-on: ubuntu-latest
    env:
      IMAGE: ${{ vars.ECR_REPO }}:${{ github.sha }}
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      - run: uv sync --locked && uv run pytest -q
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.DEPLOY_ROLE_ARN }}
          aws-region: ap-southeast-1
      - uses: aws-actions/amazon-ecr-login@v2
      - run: docker build -t "$IMAGE" . && docker push "$IMAGE"
      - run: |
          aws ecs update-express-gateway-service \
            --service-arn "${{ vars.SERVICE_ARN }}" \
            --primary-container "{\"image\":\"$IMAGE\"}"
```
Không có khoá AWS nào trong GitHub. `id-token: write` cho phép GitHub chứng minh danh tính, AWS đổi lấy quyền ngắn hạn. Khoá không tồn tại thì không lộ được.

### Quay lui
Chạy lại lệnh cập nhật với mã commit cũ. Vì image cũ còn trong kho, không cần build lại.

### Đổi database mà vẫn quay lui được
Muốn đổi cột `name` thành `legal_name`, đi bốn bước, mỗi bước một lần triển khai:
1. Thêm cột mới, cho phép trống.
2. Code ghi cả hai cột, rồi chép dữ liệu cũ sang.
3. Code chỉ đọc cột mới.
4. Vài ngày sau mới xoá cột cũ.

Ở bước nào quay lui cũng an toàn, vì bản trước vẫn thấy cột nó cần.

**Tự thử:** triển khai một bản cố ý trả lỗi 500 ở `/companies`. Bấm giờ từ lúc phát hiện tới lúc web chạy lại. Mục tiêu dưới 5 phút.

## 3 | Từ ghi chép tới chọn bài toán
Sau ba buổi hỏi chuyện, chấm điểm từng việc theo thang 1–5:

| Việc | Lặp lại | Tốn giờ | Người dùng khó chịu | Xin được dữ liệu | AI hợp không | Tổng |
|---|---|---|---|---|---|---|
| Nhập hoá đơn | 5 | 4 | 5 | 4 | 5 | 23 |
| Báo cáo tháng | 2 | 5 | 3 | 3 | 3 | 16 |
| Trả lời câu hỏi quy trình | 5 | 2 | 3 | 5 | 5 | 20 |

Điểm chỉ để so sánh. Hai câu hỏi dưới đây quan trọng hơn:
- **Họ đã thử tự giải quyết chưa?** Có file Excel tự chế hay nhóm chat riêng là dấu hiệu đau thật.
- **Sai thì hậu quả gì?** Bài đầu tiên nên là việc sai có thể sửa.

### Câu hỏi chốt cuối buổi
> "Nếu tháng tới em làm thử một bản nhỏ, chị có thể cho em 20 hoá đơn đã che thông tin và 30 phút mỗi tuần để chấm không?"

"Có, chiều nay chị gửi" là tín hiệu tốt. "Hay đó, khi nào xong cho chị xem" là lời từ chối lịch sự.

**Tự thử:** viết cho việc đứng đầu một câu dạng: "[Ai] mất [bao lâu] mỗi tuần để [việc gì], vì [lý do]".

## 4 | Terraform: hạ tầng viết bằng code
Thay vì bấm 40 nút, bạn viết ra căn nhà mong muốn. Terraform so với căn nhà đang có và chỉ sửa chỗ khác.
```hcl
terraform {
  required_providers {
    aws = { source = "hashicorp/aws" }
  }
}

provider "aws" {
  region = "ap-southeast-1"
}

resource "aws_ecr_repository" "kyb" {
  name                 = "kyb"
  image_tag_mutability = "IMMUTABLE"
}

output "repo_url" {
  value = aws_ecr_repository.kyb.repository_url
}
```
```bash
terraform init      # tải plugin
terraform plan      # xem trước, luôn đọc kỹ
terraform apply     # làm thật
terraform destroy   # dọn sạch
```
- Trong `plan`, dấu `+` là thêm, `~` là sửa, `-/+` là **xoá rồi tạo lại**. Thấy `-/+` ở database thì dừng ngay.
- File state ghi lại những gì Terraform đang quản lý, có thể chứa mật khẩu. Không commit nó. Làm nhóm thì để state ở kho chung có khoá.

**Tự thử:** sửa tên repo bằng tay trên web AWS hoặc xoá nó, rồi chạy `plan`. Terraform phát hiện ra không?
