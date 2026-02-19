import { gql, useQuery } from '@apollo/client'
import React, { useReducer } from 'react'
import { Helmet } from 'react-helmet'
import { useTranslation } from 'react-i18next'
import styled from 'styled-components'
import Layout from '../../components/layout/Layout'
import { registerMediaMarkers as registerMapboxMarkers } from '../../components/mapbox/mapboxHelperFunctions'
import { useUnifiedMap } from '../../components/map/Map'
import { urlPresentModeSetupHook } from '../../components/photoGallery/mediaGalleryReducer'
import MapPresentMarker from './MapPresentMarker'
import { PlacesAction, placesReducer } from './placesReducer'
import { mediaGeoJson } from './__generated__/mediaGeoJson'

const MapWrapper = styled.div`
  width: 100%;
  height: calc(100vh - 120px);
`

const MAP_DATA_QUERY = gql`
  query mediaGeoJson {
    myMediaGeoJson
  }
`

export type PresentMarker = {
  id: number | string
  cluster: boolean
}

const MapPage = () => {
  const { t } = useTranslation()

  const { data: mapData } = useQuery<mediaGeoJson>(MAP_DATA_QUERY, {
    fetchPolicy: 'cache-first',
  })

  const [markerMediaState, dispatchMarkerMedia] = useReducer(placesReducer, {
    presenting: false,
    activeIndex: -1,
    media: [],
  })

  const { mapContainer, map, engine, token, loading } = useUnifiedMap({
    mapboxOptions: {
      projection: { name: 'globe' as any },
    },
    configureMapbox: (mapboxMap, mapboxLibrary) => {
      mapboxMap.addControl(new mapboxLibrary.NavigationControl())
      mapboxMap.on('load', () => {
        mapboxMap.addSource('media', {
          type: 'geojson',
          data: mapData?.myMediaGeoJson as any,
          cluster: true,
          clusterRadius: 50,
        })
        registerMapboxMarkers({
          map: mapboxMap,
          mapboxLibrary,
          dispatchMarkerMedia,
        })
      })
    },
    configureAmap: (amapMap, amapLibrary) => {
      amapLibrary.plugin(['AMap.MarkerCluster'], () => {
        // We will implement Amap cluster logic here or in a helper
        if (mapData?.myMediaGeoJson) {
          const geojson = new amapLibrary.GeoJSON({
            geoJSON: mapData.myMediaGeoJson,
            getMarker: (props: any, lnglat: any) => {
              return new amapLibrary.Marker({
                position: lnglat,
                content: '<div style="width:10px;height:10px;background:red;border-radius:50%"></div>',
              })
            }
          })
          amapMap.add(geojson)
        }
      })
    }
  })

  urlPresentModeSetupHook({
    dispatchMedia: dispatchMarkerMedia,
    openPresentMode: event => {
      dispatchMarkerMedia({
        type: 'openPresentMode',
        activeIndex: event.state.activeIndex,
      })
    },
  })

  if (!loading && isNil(token)) {
    return (
      <Layout title={t('places_page.title', 'Places')}>
        <h1>Map token is not set</h1>
        <p>
          To use map related features a map token is needed.
        </p>
      </Layout>
    )
  }

  return (
    <Layout title="Places">
      <Helmet>
      </Helmet>
      <MapWrapper>{mapContainer}</MapWrapper>
      {engine === 'mapbox' && (
        <MapPresentMarker
          map={map}
          markerMediaState={markerMediaState}
          dispatchMarkerMedia={dispatchMarkerMedia}
        />
      )}
    </Layout>
  )
}

function isNil(val: any) {
  return val == null
}

export default MapPage
