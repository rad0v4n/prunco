.PHONY: web build run test

web:
	cd web && npm install && npm run build

build: web
	go build -o prunco .

run: build
	./prunco

test:
	go test ./... && cd web && npm test
