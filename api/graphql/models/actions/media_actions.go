package actions

import (
	"log"
	"os"

	"github.com/photoview/photoview/api/graphql/models"
	"github.com/pkg/errors"
	"gorm.io/gorm"
)

func MyMedia(db *gorm.DB, user *models.User, order *models.Ordering, paginate *models.Pagination) ([]*models.Media, error) {
	if err := user.FillAlbums(db); err != nil {
		return nil, err
	}

	query := db.Where("media.album_id IN (SELECT user_albums.album_id FROM user_albums WHERE user_albums.user_id = ?)",
		user.ID)
	query = models.FormatSQL(query, order, paginate)

	var media []*models.Media
	if err := query.Find(&media).Error; err != nil {
		return nil, err
	}

	return media, nil
}

func DeleteMedia(db *gorm.DB, user *models.User, mediaID int) (*models.Media, error) {
	var media models.Media
	if err := db.Joins("Album").First(&media, mediaID).Error; err != nil {
		return nil, err
	}

	// Verify ownership
	var count int64
	if err := db.Table("user_albums").Where("user_id = ? AND album_id = ?", user.ID, media.AlbumID).Count(&count).Error; err != nil {
		return nil, err
	}

	if count == 0 {
		return nil, errors.New("unauthorized: user does not own the album containing this media")
	}

	// Delete physical file
	if err := os.Remove(media.Path); err != nil && !os.IsNotExist(err) {
		return nil, errors.Wrapf(err, "failed to delete physical file: %s", media.Path)
	}

	// Delete sidecar if exists
	if media.SideCarPath != nil {
		if err := os.Remove(*media.SideCarPath); err != nil && !os.IsNotExist(err) {
			// Log error but continue
			log.Printf("Warning: failed to delete sidecar file (%s): %s", *media.SideCarPath, err)
		}
	}

	// Delete cache folder
	cachePath, err := media.CachePath()
	if err == nil {
		if err := os.RemoveAll(cachePath); err != nil {
			log.Printf("Warning: failed to delete cache folder (%s): %s", cachePath, err)
		}
	}

	// Delete from database
	if err := db.Delete(&media).Error; err != nil {
		return nil, errors.Wrap(err, "failed to delete media from database")
	}

	return &media, nil
}

func DeleteMediaList(db *gorm.DB, user *models.User, mediaIDs []int) ([]*models.Media, error) {
	deletedMedia := make([]*models.Media, 0)
	for _, id := range mediaIDs {
		media, err := DeleteMedia(db, user, id)
		if err != nil {
			// If one fails, we continue but return the error at the end or log it
			log.Printf("Error deleting media %d during batch: %s", id, err)
			continue
		}
		deletedMedia = append(deletedMedia, media)
	}
	return deletedMedia, nil
}
