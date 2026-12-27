// Package fio is a small client for the FIO REST API (https://doc.fnar.net).
package fio

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"time"
)

const DefaultBaseURL = "https://rest.fnar.net"

var ErrUnauthorized = errors.New("fio: unauthorized (check username and API key)")

type Client struct {
	BaseURL string
	HTTP    *http.Client
}

func New(baseURL string) *Client {
	if baseURL == "" {
		baseURL = DefaultBaseURL
	}
	return &Client{BaseURL: baseURL, HTTP: &http.Client{Timeout: 60 * time.Second}}
}

// get fetches path and decodes JSON into out. apiKey is sent as the Authorization header when set.
func (c *Client) get(ctx context.Context, path, apiKey string, out any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.BaseURL+path, nil)
	if err != nil {
		return err
	}
	if apiKey != "" {
		req.Header.Set("Authorization", apiKey)
	}
	resp, err := c.HTTP.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	switch {
	case resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden:
		return ErrUnauthorized
	case resp.StatusCode == http.StatusNoContent:
		return nil
	case resp.StatusCode != http.StatusOK:
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 256))
		return fmt.Errorf("fio: %s returned %d: %s", path, resp.StatusCode, b)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func (c *Client) SystemStars(ctx context.Context) ([]SystemStar, error) {
	var out []SystemStar
	return out, c.get(ctx, "/systemstars", "", &out)
}

func (c *Client) Stations(ctx context.Context) ([]Station, error) {
	var out []Station
	return out, c.get(ctx, "/exchange/station", "", &out)
}

func (c *Client) ExchangePrices(ctx context.Context) ([]ExchangePrice, error) {
	var out []ExchangePrice
	return out, c.get(ctx, "/exchange/all", "", &out)
}

func (c *Client) Materials(ctx context.Context) ([]Material, error) {
	var out []Material
	return out, c.get(ctx, "/material/allmaterials", "", &out)
}

func (c *Client) AllPlanets(ctx context.Context) ([]PlanetListItem, error) {
	var out []PlanetListItem
	return out, c.get(ctx, "/planet/allplanets", "", &out)
}

func (c *Client) Sites(ctx context.Context, user, key string) ([]Site, error) {
	var out []Site
	return out, c.get(ctx, "/sites/"+url.PathEscape(user), key, &out)
}

func (c *Client) Production(ctx context.Context, user, key string) ([]ProductionLine, error) {
	var out []ProductionLine
	return out, c.get(ctx, "/production/"+url.PathEscape(user), key, &out)
}

func (c *Client) Storage(ctx context.Context, user, key string) ([]StorageBlock, error) {
	var out []StorageBlock
	return out, c.get(ctx, "/storage/"+url.PathEscape(user), key, &out)
}

func (c *Client) Liquid(ctx context.Context, user, key string) ([]Liquid, error) {
	var out []Liquid
	return out, c.get(ctx, "/rain/userliquid/"+url.PathEscape(user), key, &out)
}

func (c *Client) Workforce(ctx context.Context, user, key string) ([]PlanetWorkforce, error) {
	var out []PlanetWorkforce
	return out, c.get(ctx, "/workforce/"+url.PathEscape(user), key, &out)
}
