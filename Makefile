.PHONY: web build run test

web:
	cd web && npm install && npm run build

build: web
	go build -o prunapp .

run: build
	./prunapp

test:
	go test ./... && cd web && npm test
