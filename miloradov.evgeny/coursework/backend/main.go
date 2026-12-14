package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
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
	Category    string            `json:"category"`
	Color       string            `json:"color"`
	Price       int               `json:"price"`
	Rating      float64           `json:"rating"`
	IsNew       bool              `json:"isNew"`
	IsHit       bool              `json:"isHit"`
	Image       string            `json:"image"`
	Description string            `json:"description"`
	Specs       map[string]string `json:"specs"`
}

type OrderItem struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	Price    int    `json:"price"`
	Quantity int    `json:"quantity"`
}

type Order struct {
	ID            int         `json:"id"`
	OrderNumber   int         `json:"orderNumber"`
	Username      string      `json:"username"`
	CreatedAt     string      `json:"createdAt"`
	Email         string      `json:"email"`
	Phone         string      `json:"phone"`
	DeliveryType  string      `json:"deliveryType"`
	Address       string      `json:"address"`
	PaymentMethod string      `json:"paymentMethod"`
	NeedPackaging bool        `json:"needPackaging"`
	Items         []OrderItem `json:"items"`
	TotalCount    int         `json:"totalCount"`
	TotalPrice    int         `json:"totalPrice"`
}

type Server struct {
	dataDir    string
	sessionsMu sync.RWMutex
	sessions   map[string]string // token -> username
	ordersMu   sync.Mutex
	goodsMu    sync.RWMutex
}

func NewServer(dataDir string) *Server {
	return &Server{
		dataDir:  dataDir,
		sessions: make(map[string]string),
	}
}

func generateToken() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin == "" {
			origin = "http://localhost:3000"
		}
		w.Header().Set("Access-Control-Allow-Origin", origin)
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *Server) getAuthenticatedUser(r *http.Request) (string, bool) {
	token := ""
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		token = strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
	}
	if token == "" {
		if cookie, err := r.Cookie("session_id"); err == nil {
			token = cookie.Value
		}
	}
	if token == "" {
		return "", false
	}

	s.sessionsMu.RLock()
	username, ok := s.sessions[token]
	s.sessionsMu.RUnlock()
	return username, ok
}

func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}

	var req struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Некорректный формат запроса"})
		return
	}

	req.Username = strings.TrimSpace(req.Username)
	req.Password = strings.TrimSpace(req.Password)

	rawUsers, err := os.ReadFile(filepath.Join(s.dataDir, "users.json"))
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения базы пользователей"})
		return
	}

	var users []User
	if err := json.Unmarshal(rawUsers, &users); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка разбора базы пользователей"})
		return
	}

	authenticated := false
	for _, u := range users {
		if u.Username == req.Username && u.Password == req.Password {
			authenticated = true
			break
		}
	}

	if !authenticated {
		writeJSON(w, http.StatusUnauthorized, map[string]string{
			"error": "такого пользователя нет, возможно неправильный логин или пароль проверьте данные",
		})
		return
	}

	token, err := generateToken()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Не удалось создать сессию"})
		return
	}

	s.sessionsMu.Lock()
	s.sessions[token] = req.Username
	s.sessionsMu.Unlock()

	http.SetCookie(w, &http.Cookie{
		Name:     "session_id",
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	writeJSON(w, http.StatusOK, map[string]string{
		"username": req.Username,
		"token":    token,
	})
}

func (s *Server) handleLogout(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}

	token := ""
	authHeader := r.Header.Get("Authorization")
	if strings.HasPrefix(authHeader, "Bearer ") {
		token = strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
	}
	if token == "" {
		if cookie, err := r.Cookie("session_id"); err == nil {
			token = cookie.Value
		}
	}

	if token != "" {
		s.sessionsMu.Lock()
		delete(s.sessions, token)
		s.sessionsMu.Unlock()
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session_id",
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})

	writeJSON(w, http.StatusOK, map[string]string{"status": "logged_out"})
}

func (s *Server) handleMe(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}
	username, ok := s.getAuthenticatedUser(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Пользователь не авторизован"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"username": username})
}

func (s *Server) handleGoods(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
		return
	}

	s.goodsMu.RLock()
	rawGoods, err := os.ReadFile(filepath.Join(s.dataDir, "goods.json"))
	s.goodsMu.RUnlock()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения списка товаров"})
		return
	}

	var goods []Product
	if err := json.Unmarshal(rawGoods, &goods); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка формата данных товаров"})
		return
	}
	if goods == nil {
		goods = []Product{}
	}

	writeJSON(w, http.StatusOK, goods)
}

func (s *Server) handleOrders(w http.ResponseWriter, r *http.Request) {
	username, ok := s.getAuthenticatedUser(r)
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "Требуется авторизация"})
		return
	}

	switch r.Method {
	case http.MethodGet:
		s.ordersMu.Lock()
		defer s.ordersMu.Unlock()

		orders, err := s.readOrdersLocked()
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения заказов"})
			return
		}

		userOrders := make([]Order, 0)
		for _, ord := range orders {
			if ord.Username == username {
				userOrders = append(userOrders, ord)
			}
		}
		writeJSON(w, http.StatusOK, userOrders)

	case http.MethodPost:
		var req struct {
			Email         string      `json:"email"`
			Phone         string      `json:"phone"`
			DeliveryType  string      `json:"deliveryType"`
			Address       string      `json:"address"`
			PaymentMethod string      `json:"paymentMethod"`
			NeedPackaging bool        `json:"needPackaging"`
			Items         []OrderItem `json:"items"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Некорректные данные заказа"})
			return
		}

		req.Phone = strings.TrimSpace(req.Phone)
		req.Address = strings.TrimSpace(req.Address)
		if req.Phone == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Укажите номер телефона"})
			return
		}
		if req.DeliveryType == "delivery" && req.Address == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Укажите адрес доставки"})
			return
		}
		if len(req.Items) == 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Корзина пуста"})
			return
		}

		totalCount := 0
		totalPrice := 0
		for _, it := range req.Items {
			if it.Quantity > 0 {
				totalCount += it.Quantity
				totalPrice += it.Price * it.Quantity
			}
		}

		s.ordersMu.Lock()
		defer s.ordersMu.Unlock()

		orders, err := s.readOrdersLocked()
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка чтения заказов"})
			return
		}

		userOrderNum := 1
		for _, ord := range orders {
			if ord.Username == username {
				userOrderNum++
			}
		}

		newOrder := Order{
			ID:            len(orders) + 1,
			OrderNumber:   userOrderNum,
			Username:      username,
			CreatedAt:     time.Now().Format("02.01.2006, 15:04"),
			Email:         strings.TrimSpace(req.Email),
			Phone:         req.Phone,
			DeliveryType:  req.DeliveryType,
			Address:       req.Address,
			PaymentMethod: req.PaymentMethod,
			NeedPackaging: req.NeedPackaging,
			Items:         req.Items,
			TotalCount:    totalCount,
			TotalPrice:    totalPrice,
		}

		orders = append(orders, newOrder)
		if err := s.writeOrdersLocked(orders); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Ошибка сохранения заказа"})
			return
		}

		log.Printf("[ORDER CREATED] user=%s orderNumber=%d totalCount=%d totalPrice=%d",
			username, newOrder.OrderNumber, newOrder.TotalCount, newOrder.TotalPrice)

		writeJSON(w, http.StatusCreated, newOrder)

	default:
		writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "Метод не поддерживается"})
	}
}

func (s *Server) readOrdersLocked() ([]Order, error) {
	path := filepath.Join(s.dataDir, "orders.json")
	raw, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			return []Order{}, nil
		}
		return nil, err
	}
	var orders []Order
	if len(strings.TrimSpace(string(raw))) == 0 {
		return []Order{}, nil
	}
	if err := json.Unmarshal(raw, &orders); err != nil {
		return nil, err
	}
	if orders == nil {
		orders = []Order{}
	}
	return orders, nil
}

func (s *Server) writeOrdersLocked(orders []Order) error {
	path := filepath.Join(s.dataDir, "orders.json")
	data, err := json.MarshalIndent(orders, "", "  ")
	if err != nil {
		return err
	}
	tmpPath := path + ".tmp"
	if err := os.WriteFile(tmpPath, data, 0644); err != nil {
		return err
	}
	return os.Rename(tmpPath, path)
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	dataDir := filepath.Join(".", "data")
	if _, err := os.Stat(dataDir); os.IsNotExist(err) {
		dataDir = filepath.Join("backend", "data")
	}

	srv := NewServer(dataDir)

	mux := http.NewServeMux()
	mux.HandleFunc("/login", srv.handleLogin)
	mux.HandleFunc("/logout", srv.handleLogout)
	mux.HandleFunc("/me", srv.handleMe)
	mux.HandleFunc("/goods", srv.handleGoods)
	mux.HandleFunc("/orders", srv.handleOrders)

	addr := ":" + port
	fmt.Printf("Gadget Hub Go Backend запущен на http://localhost%s (dataDir=%s)\n", addr, dataDir)
	log.Fatal(http.ListenAndServe(addr, withCORS(mux)))
}
