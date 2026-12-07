## Описание

- `service-a`: `GET /` — создаёт учебный заказ и вызывает `service-b`
- `service-b`: `GET /` — возвращает стоимость 1500 рублей

## Требования

- Minikube
- kubectl
- Docker

## Установка

Команды выполняются из папки `Task3/app`

### 1. Запуск Minikube

```bash
minikube start -p task31 --driver=docker --addons=ingress
kubectl config use-context task31
```

### 2. Установка cert-manager

```bash
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.3/cert-manager.yaml
kubectl -n cert-manager rollout status deployment/cert-manager-webhook --timeout=180s
```

### 3. Развертывание Jaeger

```bash
kubectl create namespace observability
kubectl create -f https://github.com/jaegertracing/jaeger-operator/releases/download/v1.51.0/jaeger-operator.yaml -n observability

kubectl -n observability set image deployment/jaeger-operator kube-rbac-proxy=quay.io/brancz/kube-rbac-proxy:v0.13.1
kubectl -n observability rollout status deployment/jaeger-operator --timeout=180s

kubectl apply -f k8s/jaeger-instance.yaml
```

Команда `set image` исправляет недоступный адрес образа в исходном манифесте

### 4. Сборка и деплой сервисов

```bash
minikube -p task31 image build -t service-a:latest services/service-a/
minikube -p task31 image build -t service-b:latest services/service-b/

kubectl apply -f k8s/services.yaml
```

## Проверка работы

```bash
kubectl get pods
```

### Тестирование сервисов

```bash
kubectl exec -it "$(kubectl get pods -l app=service-a -o jsonpath='{.items[0].metadata.name}')" -- wget -qO- http://service-a:8080
```

### Доступ к Jaeger UI

```bash
kubectl port-forward svc/simplest-query 16686:16686
```

![Трейс двух сервисов в Jaeger](./jaeger-trace.png)

## Структура проекта

- `services/service-a/` — сервис заказов
- `services/service-b/` — сервис расчёта
- `k8s/services.yaml` — конфигурация Kubernetes для сервисов
- `k8s/jaeger-instance.yaml` — конфигурация Jaeger
- `jaeger-trace.png` — скриншот трейса
