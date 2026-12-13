package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type User struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type Product struct {
	ID          int               `json:"id"`
	Name        string            `json:"name"`
	Price       int               `json:"price"`
	Rating      float64           `json:"rating"`
	Category    string            `json:"category"`
	Color       string            `json:"color"`
	IsNew       bool              `json:"isNew"`
	IsHit       bool              `json:"isHit"`
	Image       string            `json:"image"`
	Description string            `json:"description"`
	Specs       map[string]string `json:"specs"`
}

type OrderItem struct {
	ProductID int    `json:"productId"`
	Name      string `json:"name"`
	Price     int    `json:"price"`
	Quantity  int    `json:"quantity"`
}

type Order struct {
	ID           int         `json:"id"`
	Date         string      `json:"date"`
	ItemsCount   int         `json:"itemsCount"`
	TotalPrice   int         `json:"totalPrice"`
	Email        string      `json:"email,omitempty"`
	Phone        string      `json:"phone,omitempty"`
	DeliveryType string      `json:"deliveryType,omitempty"`
	Address      string      `json:"address,omitempty"`
	Payment      string      `json:"payment,omitempty"`
	NeedPackage  bool        `json:"needPackage,omitempty"`
	Items        []OrderItem `json:"items,omitempty"`
}

type Server struct {
	mu       sync.RWMutex
	sessions map[string]string // sessionID -> username
	dataDir  string
}

func NewServer(dataDir string) *Server {
	return &Server{
		sessions: make(map[string]string),
		dataDir:  dataDir,
	}
}

func generateToken() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func generateOrderID() int {
	n, err := rand.Int(rand.Reader, big.NewInt(900000))
	if err != nil {
		return int(time.Now().Unix() % 1000000)
	}
	return int(n.Int64()) + 100000
}

func (s *Server) withCORS(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == "" {
			origin = "http://localhost:3000"
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(data)
}

func (s *Server) getAuthenticatedUser(r *http.Request) (string, bool) {
	cookie, err := r.Cookie("gh_session")
	if err != nil || cookie.Value == "" {
		return "", false
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	username, ok := s.sessions[cookie.Value]
	return username, ok
}

func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}

	var creds User
	if err := json.NewDecoder(r.Body).Decode(&creds); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Некорректный формат данных"})
		return
	}

	s.mu.RLock()
	raw, err := os.ReadFile(filepath.Join(s.dataDir, "users.json"))
	s.mu.RUnlock()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения базы пользователей"})
		return
	}

	var users []User
	if err := json.Unmarshal(raw, &users); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка формата users.json"})
		return
	}

	valid := false
	for _, u := range users {
		if u.Username == creds.Username && u.Password == creds.Password {
			valid = true
			break
		}
	}

	if !valid {
		writeJSON(w, http.StatusUnauthorized, map[string]string{
			"error": "такого пользователя нет, возможно неправильный логин или пароль проверьте данные",
		})
		return
	}

	token := generateToken()
	s.mu.Lock()
	s.sessions[token] = creds.Username
	s.mu.Unlock()

	http.SetCookie(w, &http.Cookie{
		Name:     "gh_session",
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	writeJSON(w, http.StatusOK, map[string]string{
		"username": creds.Username,
		"status":   "ok",
	})
}

func (s *Server) handleLogout(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}

	if cookie, err := r.Cookie("gh_session"); err == nil {
		s.mu.Lock()
		delete(s.sessions, cookie.Value)
		s.mu.Unlock()
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "gh_session",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
	})

	writeJSON(w, http.StatusOK, map[string]string{"status": "logged_out"})
}

func (s *Server) handleMe(w http.ResponseWriter, r *http.Request) {
	username, ok := s.getAuthenticatedUser(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]bool{"authenticated": false})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"authenticated": true,
		"username":      username,
	})
}

func (s *Server) handleGoods(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}

	s.mu.RLock()
	raw, err := os.ReadFile(filepath.Join(s.dataDir, "goods.json"))
	s.mu.RUnlock()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения каталога"})
		return
	}

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(raw)
}

func (s *Server) handleOrders(w http.ResponseWriter, r *http.Request) {
	if _, ok := s.getAuthenticatedUser(r); !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Необходима авторизация"})
		return
	}

	ordersPath := filepath.Join(s.dataDir, "orders.json")

	switch r.Method {
	case http.MethodGet:
		s.mu.RLock()
		raw, err := os.ReadFile(ordersPath)
		s.mu.RUnlock()
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения заказов"})
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(raw)

	case http.MethodPost:
		var newOrder Order
		if err := json.NewDecoder(r.Body).Decode(&newOrder); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Некорректные данные заказа"})
			return
		}

		newOrder.ID = generateOrderID()
		newOrder.Date = time.Now().Format("02.01.2006")

		totalCount := 0
		totalPrice := 0
		for _, item := range newOrder.Items {
			totalCount += item.Quantity
			totalPrice += item.Price * item.Quantity
		}
		if totalCount > 0 {
			newOrder.ItemsCount = totalCount
		}
		if totalPrice > 0 {
			newOrder.TotalPrice = totalPrice
		}

		s.mu.Lock()
		defer s.mu.Unlock()

		var orders []Order
		if raw, err := os.ReadFile(ordersPath); err == nil {
			_ = json.Unmarshal(raw, &orders)
		}

		orders = append([]Order{newOrder}, orders...)

		updated, err := json.MarshalIndent(orders, "", "  ")
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка сериализации заказа"})
			return
		}
		if err := os.WriteFile(ordersPath, updated, 0644); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка сохранения заказа"})
			return
		}

		writeJSON(w, http.StatusCreated, newOrder)

	default:
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
	}
}

func main() {
	srv := NewServer("./data")

	mux := http.NewServeMux()
	mux.HandleFunc("/login", srv.withCORS(srv.handleLogin))
	mux.HandleFunc("/logout", srv.withCORS(srv.handleLogout))
	mux.HandleFunc("/me", srv.withCORS(srv.handleMe))
	mux.HandleFunc("/goods", srv.withCORS(srv.handleGoods))
	mux.HandleFunc("/orders", srv.withCORS(srv.handleOrders))

	addr := ":8080"
	fmt.Printf("Gadget Hub Backend запущен на http://localhost%s\n", addr)
	log.Fatal(http.ListenAndServe(addr, mux))
}
