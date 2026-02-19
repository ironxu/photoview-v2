package models

import (
	"os"

	"github.com/photoview/photoview/api/utils"
)

type MapConfiguration struct {
	Engine      string  `json:"engine"`
	MapboxToken *string `json:"mapboxToken"`
	AmapToken   *string `json:"amapToken"`
}

func GetMapConfiguration() MapConfiguration {
	engine := utils.EnvMapEngine.GetValue()
	if engine == "" {
		engine = "mapbox"
	}

	mapboxToken := os.Getenv("MAPBOX_TOKEN")
	var mapboxTokenPtr *string
	if mapboxToken != "" {
		mapboxTokenPtr = &mapboxToken
	}

	amapToken := utils.EnvAmapToken.GetValue()
	var amapTokenPtr *string
	if amapToken != "" {
		amapTokenPtr = &amapToken
	}

	return MapConfiguration{
		Engine:      engine,
		MapboxToken: mapboxTokenPtr,
		AmapToken:   amapTokenPtr,
	}
}